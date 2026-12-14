export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const requestUrl = new URL(request.url);

  const allowedHosts = [
    "m4na-research.pages.dev",
    "research-paper-001-install.m4na-research.pages.dev"
  ];

  if (!allowedHosts.includes(requestUrl.hostname)) {
    return new Response("Invalid authentication host.", {
      status: 403
    });
  }

  const redirectUri = requestUrl.origin + "/auth/callback";
  const SESSION_TTL = 90 * 24 * 60 * 60;

  const supabaseSecret =
    env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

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

    if (!env.MINIORANGE_CLIENT_ID) missingSettings.push("MINIORANGE_CLIENT_ID");
    if (!env.MINIORANGE_CLIENT_SECRET) missingSettings.push("MINIORANGE_CLIENT_SECRET");
    if (!env.M4NA_SESSIONS) missingSettings.push("M4NA_SESSIONS");
    if (!env.SUPABASE_URL) missingSettings.push("SUPABASE_URL");
    if (!supabaseSecret) missingSettings.push("SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY");

    if (missingSettings.length) {
      console.error("M4NA missing configuration:", missingSettings);
      return errorResponse(
        "M4NA configuration is missing: " + missingSettings.join(", "),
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
      return errorResponse("WordPress token verification failed.", 502);
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return errorResponse("WordPress did not provide an access token.", 502);
    }

    // 2. Retrieve authenticated WordPress member.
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
    const wordpressUserId = Number(wordpressProfile?.id);

    if (!Number.isSafeInteger(wordpressUserId) || wordpressUserId <= 0) {
      return errorResponse("The WordPress member profile is incomplete.", 502);
    }

    // 3. Find central M4NA member profile.
    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const profileUrl =
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?wordpress_user_id=eq." +
      encodeURIComponent(String(wordpressUserId)) +
      "&select=user_id,wordpress_user_id,display_name,email,status";

    const headers = {
      "apikey": supabaseSecret,
      "Accept": "application/json"
    };

    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      headers.Authorization = "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    const centralProfileResponse = await fetch(profileUrl, { headers });

    if (!centralProfileResponse.ok) {
      console.error(
        "M4NA central profile lookup failed:",
        centralProfileResponse.status,
        await centralProfileResponse.text()
      );

      return errorResponse("Unable to verify your central M4NA account.", 503);
    }

    const profiles = await centralProfileResponse.json();

    if (!Array.isArray(profiles) || profiles.length !== 1) {
      return errorResponse(
        "Your WordPress account is not linked to a central M4NA identity. Please contact the administrator.",
        403
      );
    }

    const member = profiles[0];

    // 4. Verify central identity.
    if (
      !member.user_id ||
      Number(member.wordpress_user_id) !== wordpressUserId
    ) {
      return errorResponse("Your central M4NA identity is incomplete.", 403);
    }

    // 5. Enforce active membership.
    if (member.status !== "active") {
      return errorResponse(
        "Your M4NA membership is not currently active. Please contact the administrator.",
        403
      );
    }

    if (!member.display_name) {
      return errorResponse(
        "Your M4NA member profile requires a display name.",
        403
      );
    }

    // 6. Create a secure 90-day session.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const now = Date.now();

    const centralUser = {
      id: member.user_id,
      wordpress_user_id: wordpressUserId,
      name: member.display_name,
      email: member.email || ""
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify({
        user: centralUser,
        createdAt: now,
        lastRenewedAt: now
      }),
      {
        expirationTtl: SESSION_TTL
      }
    );

    // 7. Complete login.
    const responseHeaders = new Headers({
      "Location": new URL("/dashboard", request.url).toString(),
      "Set-Cookie":
        "m4na_session=" + sessionId +
        "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + SESSION_TTL,
      "Cache-Control": "no-store"
    });

    responseHeaders.append("Set-Cookie", clearStateCookie);

    return new Response(null, {
      status: 302,
      headers: responseHeaders
    });

  } catch (error) {
    console.error("M4NA OAuth callback error:", error.message);

    return errorResponse("An authentication error occurred.", 500);
  }
}
