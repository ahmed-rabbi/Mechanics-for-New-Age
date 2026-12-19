export async function onRequestGet({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  const wordpressUrl = "https://mechanicsfornewage.com";
  const redirectUri = "https://m4na-research.pages.dev/auth/callback";

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  function fail(message, status = 401) {
    return new Response(
      `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>M4NA Sign-in</title>
      </head>
      <body style="font-family:Arial;text-align:center;padding:60px">
        <h2>M4NA Sign-in Unsuccessful</h2>
        <p>${message}</p>
        <a href="/login">Return to M4NA Login</a>
      </body>
      </html>`,
      {
        status,
        headers: {
          ...noCache,
          "Content-Type": "text/html; charset=UTF-8",
          "Set-Cookie": clearStateCookie
        }
      }
    );
  }

  try {
    // -----------------------------------------
    // 1. CHECK REQUIRED CONFIGURATION
    // -----------------------------------------

    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (
      !env.MINIORANGE_CLIENT_ID ||
      !env.MINIORANGE_CLIENT_SECRET ||
      !env.M4NA_WP_VERIFICATION_SECRET ||
      !env.M4NA_SESSIONS ||
      !env.SUPABASE_URL ||
      !supabaseKey
    ) {
      console.error(
        "M4NA diagnostic: Missing required authentication configuration."
      );

      return fail(
        "M4NA authentication is not fully configured.",
        503
      );
    }

    const currentUrl = new URL(request.url);

    const code = currentUrl.searchParams.get("code");
    const returnedState = currentUrl.searchParams.get("state");
    const oauthError = currentUrl.searchParams.get("error");

    if (oauthError) {
      return fail("WordPress authentication was not completed.");
    }

    if (!code || !returnedState) {
      return fail("The authentication response is incomplete.");
    }

    // -----------------------------------------
    // 2. VERIFY OAUTH STATE
    // -----------------------------------------

    const cookieHeader = request.headers.get("Cookie") || "";

    const stateCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_oauth_state="));

    const savedState = stateCookie
      ? stateCookie.substring("m4na_oauth_state=".length)
      : "";

    if (
      !savedState ||
      !/^[a-f0-9]{64}$/i.test(returnedState) ||
      savedState.length !== returnedState.length ||
      savedState !== returnedState
    ) {
      return fail(
        "Your authentication session expired or could not be verified."
      );
    }

    // -----------------------------------------
    // 3. EXCHANGE WORDPRESS AUTHORIZATION CODE
    // -----------------------------------------

    const tokenResponse = await fetch(
      wordpressUrl + "/wp-json/moserver/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json"
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: env.MINIORANGE_CLIENT_ID,
          client_secret: env.MINIORANGE_CLIENT_SECRET,
          redirect_uri: redirectUri
        })
      }
    );

    if (!tokenResponse.ok) {
      console.error(
        "M4NA diagnostic: Token exchange HTTP status:",
        tokenResponse.status
      );

      return fail(
        "WordPress could not complete the authentication exchange.",
        502
      );
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return fail(
        "WordPress did not return a valid access token.",
        502
      );
    }

    // -----------------------------------------
    // 4. RETRIEVE AUTHENTICATED WORDPRESS USER
    // -----------------------------------------

    const profileResponse = await fetch(
      wordpressUrl + "/wp-json/moserver/resource",
      {
        headers: {
          "Authorization": `Bearer ${tokenData.access_token}`,
          "Accept": "application/json"
        }
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "M4NA diagnostic: WordPress profile HTTP status:",
        profileResponse.status
      );

      return fail(
        "Unable to retrieve your WordPress account information.",
        502
      );
    }

    const wordpressProfile = await profileResponse.json();

    const wordpressUserId = Number(wordpressProfile?.id);

    const email = String(wordpressProfile?.email || "")
      .trim()
      .toLowerCase();

    if (
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      !email ||
      !email.includes("@")
    ) {
      return fail(
        "WordPress did not provide a valid member identity.",
        502
      );
    }

    // -----------------------------------------
    // 5. VERIFY WORDPRESS MEMBERSHIP ELIGIBILITY
    // -----------------------------------------

    const eligibilityResponse = await fetch(
      wordpressUrl + "/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization":
            `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`,
          "Accept": "application/json"
        },
        body: JSON.stringify({ email })
      }
    );

    if (!eligibilityResponse.ok) {
      console.error(
        "M4NA diagnostic: Eligibility HTTP status:",
        eligibilityResponse.status
      );

      return fail(
        "Your WordPress membership is not currently eligible for reader access.",
        403
      );
    }

    const eligibility = await eligibilityResponse.json();

    const verifiedEmail = String(
      eligibility.user?.email || ""
    ).trim().toLowerCase();

    const verifiedWordPressId = String(
      eligibility.user?.id || ""
    );

    if (
      eligibility.eligible !== true ||
      !eligibility.user ||
      !verifiedEmail ||
      verifiedEmail !== email ||
      verifiedWordPressId !== String(wordpressUserId)
    ) {
      return fail(
        "Your WordPress membership could not be verified.",
        403
      );
    }

    // -----------------------------------------
    // 6. FIND EXISTING CENTRAL M4NA MEMBER
    // -----------------------------------------

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const profileUrl =
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?wordpress_user_id=eq." +
      encodeURIComponent(String(wordpressUserId)) +
      "&select=user_id,wordpress_user_id,display_name,email,status";

    const supabaseHeaders = {
      "apikey": supabaseKey,
      "Accept": "application/json"
    };

    if (!env.SUPABASE_SECRET_KEY) {
      supabaseHeaders["Authorization"] =
        "Bearer " + supabaseKey;
    }

    const centralProfileResponse = await fetch(
      profileUrl,
      {
        method: "GET",
        headers: supabaseHeaders
      }
    );

    if (!centralProfileResponse.ok) {
      console.error(
        "M4NA diagnostic: Central profile lookup HTTP status:",
        centralProfileResponse.status
      );

      return fail(
        "Unable to verify your central M4NA account.",
        503
      );
    }

    const profiles = await centralProfileResponse.json();

    if (!Array.isArray(profiles) || profiles.length !== 1) {
      return fail(
        "Your WordPress account is not linked to a central M4NA identity.",
        403
      );
    }

    const member = profiles[0];

    // -----------------------------------------
    // 7. PRESERVE CENTRAL MEMBERSHIP VALIDATION
    // -----------------------------------------

    if (
      !member.user_id ||
      Number(member.wordpress_user_id) !== wordpressUserId
    ) {
      return fail(
        "Your central M4NA identity is incomplete.",
        403
      );
    }

    if (member.status !== "active") {
      return fail(
        "Your central M4NA membership is not currently active.",
        403
      );
    }

    if (!member.display_name) {
      return fail(
        "Your M4NA member profile requires a display name.",
        403
      );
    }

    // -----------------------------------------
    // 8. CREATE COMPATIBLE M4NA SESSION
    // -----------------------------------------

    const randomBytes = new Uint8Array(32);

    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const now = new Date().toISOString();

    const sessionData = {
      user: {
        id: String(member.user_id),
        wordpress_user_id: wordpressUserId,
        name: member.display_name,
        email: verifiedEmail
      },

      // Required by the Research Paper APIs.
      auth_provider: "wordpress",

      // Preserve both timestamp conventions.
      created_at: now,
      createdAt: Date.now()
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify(sessionData),
      {
        expirationTtl: 604800
      }
    );

    // -----------------------------------------
    // 9. COMPLETE LOGIN
    // -----------------------------------------

    const headers = new Headers(noCache);

    headers.set("Location", "/dashboard");

    headers.append(
      "Set-Cookie",
      clearStateCookie
    );

    headers.append(
      "Set-Cookie",
      `m4na_session=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
    );

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error(
      "M4NA diagnostic: Callback exception:",
      error?.message || "Unknown error"
    );

    return fail(
      "An unexpected authentication error occurred. Please try again.",
      500
    );
  }
}
