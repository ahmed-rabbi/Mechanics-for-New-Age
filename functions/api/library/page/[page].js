export async function onRequestGet({ request, env, params }) {
  const jsonError = (message, status) =>
    Response.json(
      { error: message },
      { status, headers: { "Cache-Control": "no-store" } }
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
    const supabaseHeaders = { apikey: supabaseKey };

    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      supabaseHeaders.Authorization =
        "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    const pageNumber = Number(params.page);
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 365) {
      return new Response("Page not found.", { status: 404 });
    }

    // Original PDF pages 2 and 4 are intentionally blank and have no image.
    if (pageNumber === 2 || pageNumber === 4) {
      return new Response("This original book page is intentionally blank.", {
        status: 404,
        headers: { "Cache-Control": "no-store" }
      });
    }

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

    const sessionData = await env.M4NA_SESSIONS.get("session:" + sessionId);
    if (!sessionData) {
      return jsonError("Your M4NA session has expired. Please sign in again.", 401);
    }

    const session = JSON.parse(sessionData);
    const wordpressUserId = Number(
      session.user?.wordpress_user_id || session.user?.id
    );

    if (!Number.isSafeInteger(wordpressUserId) || wordpressUserId <= 0) {
      return jsonError("Please sign in with your M4NA account.", 401);
    }

    const profileResponse = await fetch(
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?wordpress_user_id=eq." +
      encodeURIComponent(wordpressUserId) +
      "&select=wordpress_user_id,status",
      { headers: supabaseHeaders }
    );

    if (!profileResponse.ok) {
      console.error(
        "Book image membership verification failed:",
        profileResponse.status,
        await profileResponse.text()
      );
      return jsonError("Unable to verify your M4NA membership.", 503);
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    if (!profile || profile.status !== "active") {
      await env.M4NA_SESSIONS.delete("session:" + sessionId);
      return jsonError("An active M4NA membership is required to read this book.", 401);
    }

    // The stored 363 image files omit only original PDF pages 2 and 4.
    // Convert the original 365-page PDF number to its stored image number.
    const storedPageNumber =
      pageNumber - (pageNumber > 2 ? 1 : 0) - (pageNumber > 4 ? 1 : 0);

    const fileName =
      "page-" + String(storedPageNumber).padStart(3, "0") + ".jpg";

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
      { headers: supabaseHeaders }
    );

    if (!imageResponse.ok) {
      console.error(
        "Book photograph retrieval failed:",
        imageResponse.status,
        await imageResponse.text()
      );
      return jsonError("Book photograph unavailable.", 404);
    }

    return new Response(imageResponse.body, {
      status: 200,
      headers: {
        "Content-Type": imageResponse.headers.get("Content-Type") || "image/jpeg",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline"
      }
    });
  } catch (error) {
    console.error("M4NA library image error:", error);
    return jsonError("Unable to display this book page.", 500);
  }
}
