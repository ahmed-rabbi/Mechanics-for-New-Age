export async function onRequestGet({ request, env, params }) {
  const headers = {
    "Cache-Control": "private, no-store, no-cache, must-revalidate",
    "Pragma": "no-cache",
    "Content-Type": "application/json"
  };

  const respond = (message, status) =>
    Response.json({ error: message }, { status, headers });

  try {
    // 1. CHECK REQUIRED CONFIGURATION

    const supabaseUrl = (env.SUPABASE_URL || "").replace(/\/+$/, "");

    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !env.M4NA_SESSIONS ||
      !supabaseUrl ||
      !supabaseKey ||
      !env.M4NA_WP_VERIFICATION_SECRET
    ) {
      return respond("Required authentication configuration is missing.", 503);
    }

    // 2. VALIDATE REQUESTED PAGE

    const pageNumber = Number(params.pageNumber);

    const totalAllowedPages = Number(
      env.M4NA_RESEARCH_PAPER_001_PAGES || 23
    );

    if (
      !Number.isInteger(totalAllowedPages) ||
      totalAllowedPages < 1
    ) {
      return respond("Research paper configuration is invalid.", 503);
    }

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > totalAllowedPages
    ) {
      return respond("Invalid research paper page.", 404);
    }

    // 3. READ M4NA SESSION COOKIE

    const cookies = request.headers.get("Cookie") || "";

    const sessionCookie = cookies
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    if (!sessionCookie) {
      return respond("Please sign in to read this research paper.", 401);
    }

    let sessionId;

    try {
      sessionId = decodeURIComponent(
        sessionCookie.substring("m4na_session=".length)
      );
    } catch {
      return respond("Invalid login session.", 401);
    }

    if (
      sessionId.length < 20 ||
      sessionId.length > 256 ||
      !/^[a-zA-Z0-9._~-]+$/.test(sessionId)
    ) {
      return respond("Invalid login session.", 401);
    }

    // 4. VERIFY SESSION IN CLOUDFLARE KV

    const session = await env.M4NA_SESSIONS.get(
      `session:${sessionId}`,
      "json"
    );

    if (
      !session ||
      !session.user ||
      session.auth_provider !== "wordpress"
    ) {
      return respond("Your M4NA login session is invalid or expired.", 401);
    }

    const email = String(session.user.email || "")
      .trim()
      .toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return respond("Your M4NA account information is invalid.", 401);
    }

    // 5. VERIFY MEMBERSHIP THROUGH WORDPRESS
    // Same verification method used by the working Book APIs.

    let eligibilityResponse;

    try {
      eligibilityResponse = await fetch(
        "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility",
        {
          method: "POST",
          headers: {
            "Authorization":
              `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`,
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({ email })
        }
      );
    } catch {
      return respond("Unable to contact the M4NA membership service.", 503);
    }

    if (!eligibilityResponse.ok) {
      return respond("M4NA membership verification is temporarily unavailable.", 503);
    }

    let eligibility;

    try {
      eligibility = await eligibilityResponse.json();
    } catch {
      return respond("Invalid response from the M4NA membership service.", 503);
    }

    const verifiedEmail = String(
  eligibility.user?.email || ""
).trim().toLowerCase();

if (
  eligibility.eligible !== true ||
  !eligibility.user ||
  !verifiedEmail ||
  verifiedEmail !== email
) {
  return respond("Your account is not eligible to read this paper.", 403);
}

    // 6. LOAD EXISTING PAPER DATA FROM KV CACHE

    const cacheKey = "research-paper-001:en:v1";

    let paperData = await env.M4NA_SESSIONS.get(
      cacheKey,
      "json"
    );

    // 7. IF NOT CACHED, LOAD THE EXISTING SUPABASE STORAGE FILE

    if (!paperData) {
      const storageUrl =
        `${supabaseUrl}/storage/v1/object/` +
        "m4na-digital-library/research-paper-001-en.json";

      const storageResponse = await fetch(storageUrl, {
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`,
          "Accept": "application/json"
        }
      });

      if (!storageResponse.ok) {
        return respond("Unable to load the research paper.", 503);
      }

      try {
        paperData = await storageResponse.json();
      } catch {
        return respond("The research paper data is invalid.", 500);
      }

      if (
        !paperData ||
        !Array.isArray(paperData.pages) ||
        paperData.pages.length < totalAllowedPages
      ) {
        return respond("Research paper data is incomplete.", 500);
      }

      // Preserve the existing shared Paper cache.

      await env.M4NA_SESSIONS.put(
        cacheKey,
        JSON.stringify(paperData),
        { expirationTtl: 900 }
      );
    }

    // 8. RETURN REQUESTED PAGE

    const page = paperData.pages[pageNumber - 1];

    if (!page) {
      return respond("Research paper page not found.", 404);
    }

    return Response.json(
      {
        page: pageNumber,
        total_pages: paperData.pages.length,
        title: page.title || "",
        html: page.html || ""
      },
      { status: 200, headers }
    );

  } catch (error) {
    return respond("Unable to process the research paper request.", 500);
  }
}
