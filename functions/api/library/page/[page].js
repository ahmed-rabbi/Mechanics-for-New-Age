export async function onRequestGet({ request, env, params }) {
  const unauthorized = () =>
    Response.json(
      { error: "Please sign in with your M4NA WordPress account." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" }
      }
    );

  try {
    // 1. Check required configuration.
    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !env.M4NA_SESSIONS ||
      !env.SUPABASE_URL ||
      !supabaseKey
    ) {
      return Response.json(
        { error: "Library service is not configured." },
        { status: 503 }
      );
    }

    // 2. Validate requested page number.
    const pageNumber = Number(params.page);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 365
    ) {
      return new Response("Page not found.", {
        status: 404
      });
    }

    // 3. Read WordPress-authenticated session cookie.
    const cookieHeader =
      request.headers.get("Cookie") || "";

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
    const user = session?.user;

    const wordpressUserId =
      Number(user?.wordpress_user_id);

    if (
      user?.provider !== "wordpress" ||
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      String(user.id) !== String(wordpressUserId)
    ) {
      await env.M4NA_SESSIONS.delete(
        "session:" + sessionId
      );

      return unauthorized();
    }

    // 5. Prepare private Supabase Storage access.
    const supabaseUrl =
      env.SUPABASE_URL.replace(/\/+$/, "");

    const supabaseHeaders = {
      apikey: supabaseKey
    };

    if (supabaseKey.startsWith("eyJ")) {
      supabaseHeaders.Authorization =
        "Bearer " + supabaseKey;
    }

    // 6. Retrieve the requested page from PRIVATE storage.
    const fileName =
      `page-${String(pageNumber).padStart(3, "0")}.jpg`;

    const storagePath =
      `classical-mechanics-m4na/${fileName}`;

    const encodedPath = storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/");

    const imageResponse = await fetch(
      `${supabaseUrl}/storage/v1/object/m4na-digital-library/${encodedPath}`,
      {
        headers: supabaseHeaders
      }
    );

    if (!imageResponse.ok) {
      console.error(
        "Book page retrieval failed:",
        imageResponse.status
      );

      return new Response("Book page unavailable.", {
        status: 404,
        headers: { "Cache-Control": "no-store" }
      });
    }

    // 7. Return the protected image.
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
    console.error(
      "M4NA library error:",
      error.message
    );

    return Response.json(
      { error: "Unable to display this book page." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
