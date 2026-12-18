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

    // Only these PDF pages contain image-only content.
    const imageOnlyPages = [1, 2, 363];

    if (!imageOnlyPages.includes(pageNumber)) {
      return jsonError(
        "This page does not contain an image-only book page.",
        404
      );
    }

    // 1. VERIFY M4NA SESSION

    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    const sessionId = sessionCookie
      ? sessionCookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return jsonError("Please sign in with your M4NA account.", 401);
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

    // Use the Supabase UUID created by auth/complete.js.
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

    // 2. VERIFY ACTIVE CENTRAL MEMBERSHIP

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
        "Book image membership verification failed:",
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

    // 3. MAP ORIGINAL PDF PAGES TO STORED IMAGES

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

    // 4. RETRIEVE IMAGE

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

    // 5. RETURN IMAGE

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
