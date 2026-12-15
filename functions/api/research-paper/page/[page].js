async function verifyMember(request, env) {
  // Supabase remains necessary only for private publication storage.
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !env.M4NA_SESSIONS ||
    !env.SUPABASE_URL ||
    !supabaseKey
  ) {
    return {
      error: "service_unavailable",
      status: 503
    };
  }

  // Read the M4NA session cookie.
  const cookieHeader =
    request.headers.get("Cookie") || "";

  const cookie = cookieHeader
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("m4na_session="));

  const sessionId = cookie
    ? cookie.substring("m4na_session=".length)
    : "";

  if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
    return {
      error: "unauthorized",
      status: 401
    };
  }

  // Retrieve the session from Cloudflare KV.
  const sessionData = await env.M4NA_SESSIONS.get(
    "session:" + sessionId
  );

  if (!sessionData) {
    return {
      error: "unauthorized",
      status: 401
    };
  }

  let session;

  try {
    session = JSON.parse(sessionData);
  } catch {
    return {
      error: "unauthorized",
      status: 401
    };
  }

  // Verify that this is a valid WordPress-authenticated session.
  const user = session?.user;

  const wordpressUserId = Number(
    user?.wordpress_user_id
  );

  if (
    user?.provider !== "wordpress" ||
    !Number.isSafeInteger(wordpressUserId) ||
    wordpressUserId <= 0 ||
    String(user.id) !== String(wordpressUserId)
  ) {
    await env.M4NA_SESSIONS.delete(
      "session:" + sessionId
    );

    return {
      error: "unauthorized",
      status: 401
    };
  }

  // Prepare credentials for private Supabase Storage.
  const supabaseUrl =
    env.SUPABASE_URL.replace(/\/+$/, "");

  const headers = {
    apikey: supabaseKey
  };

  if (supabaseKey.startsWith("eyJ")) {
    headers.Authorization =
      "Bearer " + supabaseKey;
  }

  return {
    ok: true,
    supabaseUrl,
    headers
  };
}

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

export async function onRequestGet({
  request,
  env,
  params
}) {
  try {
    // 1. Verify WordPress login through Cloudflare KV.
    const auth = await verifyMember(request, env);

    if (!auth.ok) {
      return jsonError(
        auth.error,
        auth.status
      );
    }

    // 2. Validate requested page.
    const n = Number(params.page);

    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > Number(
        env.M4NA_RESEARCH_PAPER_001_PAGES || 30
      )
    ) {
      return new Response(
        "Page not found",
        { status: 404 }
      );
    }

    // 3. Retrieve cached publication data if available.
    const cacheKey =
      "research-paper-001:en:v1";

    let paperData = await env.M4NA_SESSIONS.get(
      cacheKey
    );

    // 4. Otherwise retrieve the private Supabase object.
    if (!paperData) {
      const storageResponse = await fetch(
        auth.supabaseUrl +
        "/storage/v1/object/m4na-digital-library/research-paper-001-en.json",
        {
          headers: auth.headers
        }
      );

      if (!storageResponse.ok) {
        console.error(
          "Private research storage error:",
          storageResponse.status
        );

        return jsonError(
          "Research paper content is not installed in private storage",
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

    // 5. Read the requested page.
    const data = JSON.parse(paperData);

    const page = data.pages?.[n - 1];

    if (!page) {
      return new Response(
        "Page not found",
        { status: 404 }
      );
    }

    // 6. Return the requested page.
    return Response.json(
      {
        page: n,
        total_pages: data.pages.length,
        title: page.title,
        html: page.html
      },
      {
        headers: {
          "Cache-Control":
            "private, no-store, max-age=0",

          "X-Content-Type-Options":
            "nosniff"
        }
      }
    );

  } catch (error) {
    console.error(
      "M4NA research page error:",
      error
    );

    return jsonError(
      "Unable to load research page",
      500
    );
  }
}
