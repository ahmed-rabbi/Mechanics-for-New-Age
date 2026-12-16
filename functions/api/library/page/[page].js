export async function onRequestGet({ request, env, params }) {
  const unauthorized = () =>
    Response.json(
      { error: "Please sign in with your M4NA account to read this book." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" }
      }
    );

  try {
    // 1. Support the configured Supabase secret key.
    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseKey) {
      return Response.json(
        { error: "Library service is not configured." },
        { status: 503 }
      );
    }

    const supabaseHeaders = {
      "apikey": supabaseKey
    };

    // Legacy service-role JWT compatibility.
    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      supabaseHeaders["Authorization"] =
        "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    // 2. Validate page number.
    const pageNumber = Number(params.page);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 363
    ) {
      return new Response("Page not found.", { status: 404 });
    }

    // 3. Read M4NA session cookie.
    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    const sessionId = sessionCookie
      ? sessionCookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return unauthorized();
    }

    // 4. Verify session in Cloudflare KV.
    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return unauthorized();
    }

    const session = JSON.parse(sessionData);
    const userId = session.user?.id;

    if (!userId) {
      return unauthorized();
    }

    // 5. Verify active membership in Supabase.
    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const profileResponse = await fetch(
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?user_id=eq." + encodeURIComponent(userId) +
      "&select=user_id,status",
      {
        headers: supabaseHeaders
      }
    );

    if (!profileResponse.ok) {
      return Response.json(
        { error: "Unable to verify membership." },
        { status: 503 }
      );
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    if (!profile || profile.status !== "active") {
      await env.M4NA_SESSIONS.delete("session:" + sessionId);
      return unauthorized();
    }

    // 6. Retrieve the replacement photograph from the private bucket.
    const fileName =
      "page-" + String(pageNumber).padStart(3, "0") + ".jpg";

    const storagePath =
      "classical-mechanics-m4na-363-staging/" + fileName;

    const encodedPath = storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/");

    const imageResponse = await fetch(
      supabaseUrl +
      "/storage/v1/object/m4na-digital-library/" +
      encodedPath,
      {
        headers: supabaseHeaders
      }
    );

    if (!imageResponse.ok) {
      console.error(
        "Book photograph retrieval failed:",
        imageResponse.status
      );

      return new Response("Book photograph unavailable.", {
        status: 404,
        headers: { "Cache-Control": "no-store" }
      });
    }

    // 7. Return photograph without exposing credentials.
    return new Response(imageResponse.body, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline"
      }
    });

  } catch (error) {
    console.error("M4NA library image error:", error);

    return Response.json(
      { error: "Unable to display this book page." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
