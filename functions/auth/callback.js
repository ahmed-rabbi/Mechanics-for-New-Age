export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const redirectUri = "https://m4na-research.pages.dev/auth/callback";

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  function errorResponse(message, status = 400) {
    return new Response(message, {
      status,
      headers: {
        "Set-Cookie": clearStateCookie,
        "Cache-Control": "no-store"
      }
    });
  }

  try {
    const missingSettings = [];

    if (!env.MINIORANGE_CLIENT_ID)
      missingSettings.push("MINIORANGE_CLIENT_ID");

    if (!env.MINIORANGE_CLIENT_SECRET)
      missingSettings.push("MINIORANGE_CLIENT_SECRET");

    if (!env.M4NA_SESSIONS)
      missingSettings.push("M4NA_SESSIONS");

    if (!env.SUPABASE_URL)
      missingSettings.push("SUPABASE_URL");

    if (!env.M4NA_WP_VERIFICATION_SECRET)
      missingSettings.push("M4NA_WP_VERIFICATION_SECRET");

    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (!supabaseKey)
      missingSettings.push("SUPABASE_SECRET_KEY");

    if (missingSettings.length > 0) {
      console.error("M4NA missing configuration:", missingSettings);

      return errorResponse(
        "M4NA authentication configuration is incomplete.",
        503
      );
    }

    const url = new URL(request.url);

    const code = url.searchParams.get("code");
    const returnedState = url.searchParams.get("state");

    const cookies = request.headers.get("Cookie") || "";

    const stateCookie = cookies
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_oauth_state="));

    const savedState = stateCookie
      ? stateCookie.substring("m4na_oauth_state=".length)
      : "";

    function secureCompare(a, b) {
      if (!a || !b || a.length !== b.length) return false;
      let difference = 0;

      for (let i = 0; i < a.length; i++) {
        difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
      }

      return difference === 0;
    }

    if (!secureCompare(savedState, returnedState)) {
      return errorResponse("Login verification failed. Please try again.");
    }

    if (!code) {
      return errorResponse("Authorization code was not received.");
    }

    // 1. Exchange WordPress authorization code.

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
      console.error("WordPress token exchange failed:", tokenResponse.status);
      return errorResponse("WordPress token verification failed.", 502);
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return errorResponse("WordPress did not provide an access token.", 502);
    }

    // 2. Retrieve authenticated WordPress profile.

    const profileResponse = await fetch(
      wordpressUrl + "/wp-json/moserver/resource",
      {
        headers: {
          "Authorization": "Bearer " + tokenData.access_token,
          "Accept": "application/json"
        }
      }
    );

    if (!profileResponse.ok) {
      return errorResponse(
        "Could not retrieve the WordPress member profile.",
        502
      );
    }

    const wordpressProfile = await profileResponse.json();

    const wordpressUserId = Number(
      wordpressProfile && wordpressProfile.id
    );

    const wordpressEmail = String(
      wordpressProfile && wordpressProfile.email || ""
    ).trim().toLowerCase();

    if (
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wordpressEmail)
    ) {
      return errorResponse(
        "The WordPress member profile is incomplete.",
        502
      );
    }

    // 3. Verify active and confirmed WordPress membership.

    const eligibilityResponse = await fetch(
      wordpressUrl + "/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Authorization":
            "Bearer " + env.M4NA_WP_VERIFICATION_SECRET,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          email: wordpressEmail
        })
      }
    );

    if (!eligibilityResponse.ok) {
      console.error(
        "WordPress eligibility verification failed:",
        eligibilityResponse.status
      );

      return errorResponse(
        "Unable to verify your M4NA membership.",
        503
      );
    }

    const eligibility = await eligibilityResponse.json();

    const verifiedEmail = String(
      eligibility.user && eligibility.user.email || ""
    ).trim().toLowerCase();

    const verifiedUserId = Number(
      eligibility.user && eligibility.user.id
    );

    if (
      eligibility.eligible !== true ||
      verifiedUserId !== wordpressUserId ||
      verifiedEmail !== wordpressEmail
    ) {
      return errorResponse(
        "Your WordPress account is not eligible for M4NA member access.",
        403
      );
    }

    // 4. Find the existing central M4NA member profile.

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
      supabaseHeaders["Authorization"] = "Bearer " + supabaseKey;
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
        "M4NA central profile lookup failed:",
        centralProfileResponse.status
      );

      return errorResponse(
        "Unable to verify your central M4NA account.",
        503
      );
    }

    const profiles = await centralProfileResponse.json();

    if (!Array.isArray(profiles) || profiles.length !== 1) {
      return errorResponse(
        "Your WordPress account is not linked to a central M4NA identity.",
        403
      );
    }

    const member = profiles[0];

    if (
      !member.user_id ||
      Number(member.wordpress_user_id) !== wordpressUserId
    ) {
      return errorResponse(
        "Your central M4NA identity is incomplete.",
        403
      );
    }

    if (member.status !== "active") {
      return errorResponse(
        "Your central M4NA membership is not active.",
        403
      );
    }

    if (!member.display_name) {
      return errorResponse(
        "Your M4NA member profile requires a display name.",
        403
      );
    }

    // 5. Create compatible central M4NA session.

    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const centralUser = {
      id: member.user_id,
      wordpress_user_id: wordpressUserId,
      name: member.display_name,
      email: verifiedEmail
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify({
        user: centralUser,
        auth_provider: "wordpress",
        created_at: Date.now(),
        createdAt: Date.now()
      }),
      {
        expirationTtl: 604800
      }
    );

    // 6. Complete login.

    const responseHeaders = new Headers({
      "Location": new URL("/dashboard", request.url).toString(),
      "Set-Cookie":
        "m4na_session=" + sessionId +
        "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800",
      "Cache-Control": "no-store"
    });

    responseHeaders.append("Set-Cookie", clearStateCookie);

    return new Response(null, {
      status: 302,
      headers: responseHeaders
    });

  } catch (error) {
    console.error("M4NA OAuth callback error:", error.message);

    return errorResponse(
      "An authentication error occurred.",
      500
    );
  }
}
