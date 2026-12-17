function jsonError(error, status) {
  return Response.json(
    { error },
    {
      status,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}

export async function onRequestGet({ request, env, params }) {
  try {
    // 1. Supabase configuration
    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseKey) {
      return jsonError(
        "Library service is not configured.",
        503
      );
    }

    const supabaseHeaders = {
      apikey: supabaseKey
    };

    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      supabaseHeaders.Authorization =
        "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // 2. Validate requested page
    const pageNumber = Number(params.page);

    const totalAllowedPages = Number(
      env.M4NA_RESEARCH_PAPER_001_PAGES || 23
    );

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > totalAllowedPages
    ) {
      return new Response("Page not found.", {
        status: 404
      });
    }

    // 3. Read M4NA session cookie
    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    const sessionId = sessionCookie
      ? sessionCookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return jsonError(
        "Please sign in with your M4NA account.",
        401
      );
    }

    // 4. Retrieve session from Cloudflare KV
    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return jsonError(
        "Your M4NA session has expired. Please sign in again.",
        401
      );
    }

    const session = JSON.parse(sessionData);

    // 5. Identify the WordPress member
    // This matches the working English Research Paper API.
    const wordpressUserId = Number(
      session.user?.wordpress_user_id || session.user?.id
    );

    if (
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0
    ) {
      return jsonError(
        "Please sign in with your M4NA account.",
        401
      );
    }

    // 6. Verify active M4NA membership
    const profileResponse = await fetch(
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?wordpress_user_id=eq." +
      encodeURIComponent(wordpressUserId) +
      "&select=wordpress_user_id,status",
      {
        headers: supabaseHeaders
      }
    );

    if (!profileResponse.ok) {
      const errorDetails = await profileResponse.text();

      console.error(
        "Research Paper text membership verification failed:",
        profileResponse.status,
        errorDetails
      );

      return jsonError(
        "Unable to verify your M4NA membership.",
        503
      );
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    if (!profile || profile.status !== "active") {
      await env.M4NA_SESSIONS.delete(
        "session:" + sessionId
      );

      return jsonError(
        "An active M4NA membership is required to read this paper.",
        401
      );
    }

    // 7. Retrieve cached publication data
    const cacheKey = "research-paper-001:en:v1";

    let paperData = await env.M4NA_SESSIONS.get(cacheKey);

    if (!paperData) {
      const storageResponse = await fetch(
        supabaseUrl +
        "/storage/v1/object/m4na-digital-library/research-paper-001-en.json",
        {
          headers: supabaseHeaders
        }
      );

      if (!storageResponse.ok) {
        const storageError = await storageResponse.text();

        console.error(
          "Private research storage error:",
          storageResponse.status,
          storageError
        );

        return jsonError(
          "Research paper content is unavailable.",
          503
        );
      }

      paperData = await storageResponse.text();

      await env.M4NA_SESSIONS.put(
        cacheKey,
        paperData,
        {
          expirationTtl: 900
        }
      );
    }

    // 8. Extract requested page text
    const data = JSON.parse(paperData);

    const page = data.pages?.[pageNumber - 1];

    if (!page) {
      return new Response("Page not found.", {
        status: 404
      });
    }

    // 9. Return original English text for translation
    return Response.json(
      {
        page: pageNumber,
        total_pages: data.pages.length,
        title: page.title,
        text: page.text
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );

  } catch (error) {
    console.error(
      "M4NA research text error:",
      error
    );

    return jsonError(
      "Unable to retrieve research text.",
      500
    );
  }
}
