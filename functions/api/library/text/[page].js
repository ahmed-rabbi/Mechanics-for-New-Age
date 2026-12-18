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

    if (!env.SUPABASE_SECRET_KEY) {
      supabaseHeaders.Authorization = "Bearer " + supabaseKey;
    }

    const TOTAL_PAGES = 363;
    const pageNumber = Number(params.page);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > TOTAL_PAGES
    ) {
      return jsonError("Page not found.", 404);
    }

    // 1. READ AND VALIDATE M4NA SESSION COOKIE

    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    let sessionId = "";

    if (sessionCookie) {
      let rawValue = sessionCookie.substring(
        "m4na_session=".length
      ).trim();

      // Support URL-encoded cookie values.
      try {
        rawValue = decodeURIComponent(rawValue);
      } catch {
        return jsonError(
          "Your M4NA session cookie is invalid. Please sign in again.",
          401
        );
      }

      // Support cookie values enclosed in quotation marks.
      if (
        rawValue.length >= 2 &&
        rawValue.startsWith('"') &&
        rawValue.endsWith('"')
      ) {
        rawValue = rawValue.slice(1, -1);
      }

      sessionId = rawValue;
    }

    // Validate a safe session identifier.
    // The actual session must also exist in M4NA_SESSIONS.
    if (
      typeof sessionId !== "string" ||
      sessionId.length < 20 ||
      sessionId.length > 256 ||
      !/^[a-zA-Z0-9._~-]+$/.test(sessionId)
    ) {
      return jsonError(
        "Please sign in with your M4NA account.",
        401
      );
    }

    // 2. VERIFY STORED SESSION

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

    const userId = session.user?.id;

    if (
      typeof userId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
    ) {
      return jsonError(
        "Your M4NA session identity is invalid. Please sign in again.",
        401
      );
    }

    // 3. VERIFY ACTIVE CENTRAL MEMBERSHIP

    const profileResponse = await fetch(
      supabaseUrl +
        "/rest/v1/m4na_member_profiles" +
        "?user_id=eq." +
        encodeURIComponent(userId) +
        "&select=user_id,status",
      {
        headers: supabaseHeaders
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "M4NA membership verification failed:",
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
      return jsonError(
        "An active M4NA membership is required to read this book.",
        403
      );
    }

    // 4. IMAGE-ONLY PAGES

    if ([1, 2, 363].includes(pageNumber)) {
      return Response.json(
        {
          pdf_page: pageNumber,
          text_en: ""
        },
        { headers: noCache }
      );
    }

    // 5. LOAD EXISTING TEXT DATASET

    const cacheKey = "library:text:en:363-preview:v1";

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
        { expirationTtl: 3600 }
      );
    }

    // 6. VALIDATE DATASET

    const book = JSON.parse(bookData);

    if (
      !Array.isArray(book.pages) ||
      Number(book.source_pdf_pages) !== TOTAL_PAGES
    ) {
      throw new Error("Invalid 363-page book dataset.");
    }

    // 7. RETURN REQUESTED PAGE

    const page = book.pages.find(
      item => Number(item.pdf_page) === pageNumber
    );

    if (!page) {
      return jsonError(
        "English text for this page is not present in the dataset.",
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
    console.error("M4NA book text error:", error.message);

    return jsonError(
      "Unable to retrieve book text.",
      500
    );
  }
}
