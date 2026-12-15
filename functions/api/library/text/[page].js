export async function onRequestGet({ request, env, params }) {
  const unauthorized = () =>
    Response.json(
      { error: "Please sign in with your M4NA WordPress account." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );

  try {
    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY;

    if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseKey) {
      return Response.json(
        { error: "Library service is not configured." },
        { status: 503 }
      );
    }

    const pageNumber = Number(params.page);

    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 365) {
      return new Response("Page not found.", { status: 404 });
    }

    const cookieHeader = request.headers.get("Cookie") || "";
    const cookie = cookieHeader
      .split(";")
      .map(v => v.trim())
      .find(v => v.startsWith("m4na_session="));

    const sessionId = cookie
      ? cookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return unauthorized();
    }

    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return unauthorized();
    }

    const session = JSON.parse(sessionData);
    const user = session?.user;
    const wordpressUserId = Number(user?.wordpress_user_id);

    if (
      user?.provider !== "wordpress" ||
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      String(user.id) !== String(wordpressUserId)
    ) {
      await env.M4NA_SESSIONS.delete("session:" + sessionId);
      return unauthorized();
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const supabaseHeaders = { apikey: supabaseKey };

    if (supabaseKey.startsWith("eyJ")) {
      supabaseHeaders.Authorization = "Bearer " + supabaseKey;
    }

    const cacheKey = "library:text:en:v2";
    let bookData = await env.M4NA_SESSIONS.get(cacheKey);

    if (!bookData) {
      const storagePath =
        "classical-mechanics-m4na-text/m4na-book-text-en.json";

      const encodedPath = storagePath
        .split("/")
        .map(encodeURIComponent)
        .join("/");

      const response = await fetch(
        `${supabaseUrl}/storage/v1/object/m4na-digital-library/${encodedPath}`,
        { headers: supabaseHeaders }
      );

      if (!response.ok) {
        console.error("Book text retrieval failed:", response.status);

        return Response.json(
          { error: "Book text is temporarily unavailable." },
          { status: 503 }
        );
      }

      bookData = await response.text();

      await env.M4NA_SESSIONS.put(
        cacheKey,
        bookData,
        { expirationTtl: 3600 }
      );
    }

    const book = JSON.parse(bookData);

    if (!Array.isArray(book.pages)) {
      throw new Error("Invalid book text structure.");
    }

    const page = book.pages.find(
      item => Number(item.pdf_page) === pageNumber
    );

    if (!page) {
      return new Response("Page not found.", { status: 404 });
    }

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
    console.error("M4NA book text error:", error.message);

    return Response.json(
      { error: "Unable to retrieve book text." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
