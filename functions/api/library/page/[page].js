export async function onRequestGet({ request, env, params }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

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

    // 2. CHECK IMAGE-ONLY PAGES

    const imageOnlyPages = [1, 2, 363];

    if (!imageOnlyPages.includes(pageNumber)) {
      return jsonError(
        "This page does not contain an image-only book page.",
        404
      );
    }

    // 3. READ M4NA SESSION COOKIE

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

    // 4. VERIFY STORED WORDPRESS SESSION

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

    // 5. VERIFY CURRENT WORDPRESS MEMBERSHIP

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
        "Book image WordPress eligibility service returned:",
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

    // 6. MAP ORIGINAL PDF PAGES TO EXISTING STORED IMAGES

    const imagePageMap = {
      1: 1,
      2: 2,
      363: 363
    };

    const storedPageNumber = imagePageMap[pageNumber];

    const fileName =
      "page-" +
      String(storedPageNumber).padStart(3, "0") +
      ".jpg";

    const storagePath =
      "classical-mechanics-m4na-363-staging/" +
      fileName;

    const encodedPath = storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/");

    // 7. RETRIEVE EXISTING IMAGE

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
        "Book image retrieval failed:",
        imageResponse.status,
        await imageResponse.text()
      );

      return jsonError(
        "Book photograph unavailable.",
        404
      );
    }

    // 8. RETURN IMAGE

    return new Response(imageResponse.body, {
      status: 200,
      headers: {
        "Content-Type":
          imageResponse.headers.get("Content-Type") ||
          "image/jpeg",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline"
      }
    });

  } catch (error) {
    console.error(
      "M4NA library image error:",
      error.message
    );

    return jsonError(
      "Unable to display this book page.",
      500
    );
  }
}
