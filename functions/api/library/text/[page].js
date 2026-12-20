export async function onRequestGet({ request, env, params }) {
  const noCache = { "Cache-Control": "no-store" };

  const jsonError = (message, status) =>
    Response.json(
      { error: message },
      { status, headers: noCache }
    );

  try {
    // 1. CHECK REQUIRED CONFIGURATION

    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (
      !env.M4NA_SESSIONS ||
      !env.SUPABASE_URL ||
      !supabaseKey ||
      !env.M4NA_WP_VERIFICATION_SECRET
    ) {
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

    // 2. READ M4NA SESSION COOKIE

    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    if (!sessionCookie) {
      return jsonError(
        "Please sign in with your M4NA account.",
        401
      );
    }

    let sessionId = sessionCookie
      .substring("m4na_session=".length)
      .trim();

    try {
      sessionId = decodeURIComponent(sessionId);
    } catch {
      return jsonError(
        "Your M4NA session cookie is invalid. Please sign in again.",
        401
      );
    }

    if (
      sessionId.length < 20 ||
      sessionId.length > 256 ||
      !/^[a-zA-Z0-9._~-]+$/.test(sessionId)
    ) {
      return jsonError(
        "Your M4NA session is invalid. Please sign in again.",
        401
      );
    }

    // 3. VERIFY STORED WORDPRESS SESSION

    const sessionKey = "session:" + sessionId;
    const sessionData = await env.M4NA_SESSIONS.get(sessionKey);

    if (!sessionData) {
      return jsonError(
        "Your M4NA session has expired. Please sign in again.",
        401
      );
    }

    const session = JSON.parse(sessionData);

    const wordpressUserId = String(
      session.user?.wordpress_user_id || ""
    );

    const sessionUserId = String(session.user?.id || "");

    if (
      !session.user ||
      session.auth_provider !== "wordpress" ||
      !wordpressUserId ||
      sessionUserId !== wordpressUserId
    ) {
      await env.M4NA_SESSIONS.delete(sessionKey);

      return jsonError(
        "Your M4NA session identity is invalid. Please sign in again.",
        401
      );
    }

    const email = String(session.user.email || "")
      .trim()
      .toLowerCase();

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return jsonError(
        "Your M4NA account email is invalid. Please sign in again.",
        401
      );
    }

    // 4. VERIFY CURRENT WORDPRESS MEMBERSHIP

    const eligibilityResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Authorization":
            "Bearer " + env.M4NA_WP_VERIFICATION_SECRET,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ email })
      }
    );

    if (!eligibilityResponse.ok) {
      console.error(
        "WordPress eligibility service returned:",
        eligibilityResponse.status
      );

      return jsonError(
        "Unable to verify your M4NA membership. Please try again later.",
        503
      );
    }

    const eligibility = await eligibilityResponse.json();

    const verifiedEmail = String(eligibility.user?.email || "")
      .trim()
      .toLowerCase();

    const verifiedUserId = String(eligibility.user?.id || "");

    if (
      eligibility.eligible !== true ||
      !eligibility.user ||
      verifiedEmail !== email ||
      verifiedUserId !== wordpressUserId
    ) {
      return jsonError(
        "An active, email-verified M4NA membership is required to read this book.",
        403
      );
    }

    // 5. IMAGE-ONLY PAGES

    if ([1, 2, 363].includes(pageNumber)) {
      return Response.json(
        {
          pdf_page: pageNumber,
          text_en: ""
        },
        { headers: noCache }
      );
    }

    // 6. LOAD EXISTING TEXT DATASET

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

    // 7. VALIDATE EXISTING DATASET

    const book = JSON.parse(bookData);

    if (
      !Array.isArray(book.pages) ||
      Number(book.source_pdf_pages) !== TOTAL_PAGES
    ) {
      throw new Error("Invalid 363-page book dataset.");
    }

    // 8. RETURN REQUESTED PAGE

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
