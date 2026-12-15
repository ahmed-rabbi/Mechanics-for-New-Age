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

    // 2. Validate page number.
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

    // 3. Read WordPress-authenticated session.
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

    // 4. Retrieve session from Cloudflare KV.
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

    // 6. Retrieve the existing private book text.
    const cacheKey = "library:text:en:v1";

    let bookData = await env.M4NA_SESSIONS.get(
      cacheKey
    );

    if (!bookData) {
      const storagePath =
        "classical-mechanics-m4na-text/m4na-book-text-en.json";

      const encodedPath = storagePath
        .split("/")
        .map(encodeURIComponent)
        .join("/");

      const bookResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/m4na-digital-library/${encodedPath}`,
        {
          headers: supabaseHeaders
        }
      );

      if (!bookResponse.ok) {
        console.error(
          "Book text retrieval failed:",
          bookResponse.status
        );

        return Response.json(
          { error: "Book text is temporarily unavailable." },
          {
            status: 503,
            headers: { "Cache-Control": "no-store" }
          }
        );
      }

      bookData = await bookResponse.text();

      await env.M4NA_SESSIONS.put(
        cacheKey,
        bookData,
        { expirationTtl: 3600 }
      );
    }

    // 7. Extract the requested original English page.
    const book = JSON.parse(bookData);

    if (!Array.isArray(book.pages)) {
      throw new Error("Invalid book text structure.");
    }

    const page = book.pages.find(
      item => Number(item.pdf_page) === pageNumber
    );

    if (!page) {
      return new Response("Page not found.", {
        status: 404
      });
    }

    // 8. Return the requested page.
    return Response.json(
      {
        pdf_page: pageNumber,
        text_en: page.text_en || ""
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
      "M4NA book text error:",
      error.message
    );

    return Response.json(
      { error: "Unable to retrieve book text." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
