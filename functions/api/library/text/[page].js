export async function onRequestGet({ request, env, params }) {
  const noCache = { "Cache-Control": "no-store" };

  const jsonError = (message, status) =>
    Response.json(
      { error: message },
      { status, headers: noCache }
    );

  try {
    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseKey) {
      return jsonError("Library service is not configured.", 503);
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const supabaseHeaders = {
      apikey: supabaseKey
    };

    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      supabaseHeaders.Authorization =
        "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    // Corrected Classical Mechanics PDF: 363 pages.
    const TOTAL_PAGES = 363;

    const pageNumber = Number(params.page);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > TOTAL_PAGES
    ) {
      return new Response("Page not found.", {
        status: 404,
        headers: noCache
      });
    }

    // --------------------------------------------------
    // 1. M4NA SESSION VERIFICATION
    // --------------------------------------------------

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

    const wordpressUserId = Number(
      session.user?.wordpress_user_id ||
      session.user?.id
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

    // --------------------------------------------------
    // 2. ACTIVE MEMBERSHIP VERIFICATION
    // --------------------------------------------------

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
      console.error(
        "M4NA book membership verification failed:",
        profileResponse.status,
        await profileResponse.text()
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
        "An active M4NA membership is required to read this book.",
        401
      );
    }

    // --------------------------------------------------
    // 3. IMAGE-ONLY PDF PAGES
    // --------------------------------------------------

    // These pages contain images rather than extracted text.
    // The separate image API must supply their images.

    if ([1, 2, 363].includes(pageNumber)) {
      return Response.json(
        {
          pdf_page: pageNumber,
          text_en: ""
        },
        {
          headers: {
            ...noCache,
            "X-Content-Type-Options": "nosniff"
          }
        }
      );
    }

    // --------------------------------------------------
    // 4. LOAD CLASSICAL MECHANICS TEXT DATASET
    // --------------------------------------------------

    const cacheKey =
      "library:text:en:363-preview:v1";

    let bookData = await env.M4NA_SESSIONS.get(cacheKey);

    if (!bookData) {
      const storagePath =
        "classical-mechanics-m4na-text-363-staging/m4na-book-text-en.json";

      const encodedPath = storagePath
        .split("/")
        .map(encodeURIComponent)
        .join("/");

      const bookResponse = await fetch(
        supabaseUrl +
          "/storage/v1/object/m4na-digital-library/" +
          encodedPath,
        {
          headers: supabaseHeaders
        }
      );

      if (!bookResponse.ok) {
        console.error(
          "Book text retrieval failed:",
          bookResponse.status,
          await bookResponse.text()
        );

        return jsonError(
          "Book text is temporarily unavailable.",
          503
        );
      }

      bookData = await bookResponse.text();

      await env.M4NA_SESSIONS.put(
        cacheKey,
        bookData,
        {
          expirationTtl: 3600
        }
      );
    }

    // --------------------------------------------------
    // 5. VALIDATE THE 363-PAGE DATASET
    // --------------------------------------------------

    const book = JSON.parse(bookData);

    if (
      !Array.isArray(book.pages) ||
      Number(book.source_pdf_pages) !== TOTAL_PAGES
    ) {
      throw new Error(
        "Invalid Classical Mechanics 363-page dataset."
      );
    }

    // --------------------------------------------------
    // 6. FIND THE REQUESTED ORIGINAL PDF PAGE
    // --------------------------------------------------

    const page = book.pages.find(
      item => Number(item.pdf_page) === pageNumber
    );

    if (!page) {
      return jsonError(
        "English text for this original PDF page is not present in the book text file.",
        404
      );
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
    console.error(
      "M4NA book text error:",
      error.message
    );

    return jsonError(
      "Unable to retrieve book text.",
      500
    );
  }
}
