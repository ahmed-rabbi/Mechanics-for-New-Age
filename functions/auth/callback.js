export async function onRequestGet({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  // Use exactly the same hostname that initiated login.
  const currentUrl = new URL(request.url);
  const redirectUri = `${currentUrl.origin}/auth/callback`;

  const loginUrl = "/login";

  function fail(message) {
    return new Response(
      `<!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><title>M4NA Sign-in</title></head>
      <body style="font-family:Arial;text-align:center;padding:60px">
      <h2>M4NA Sign-in Unsuccessful</h2>
      <p>${message}</p>
      <a href="${loginUrl}">Return to M4NA Login</a>
      </body></html>`,
      {
        status: 401,
        headers: {
          ...noCache,
          "Content-Type": "text/html; charset=UTF-8",
          "Set-Cookie": clearStateCookie
        }
      }
    );
  }

  try {
    if (
      !env.MINIORANGE_CLIENT_ID ||
      !env.MINIORANGE_CLIENT_SECRET ||
      !env.M4NA_WP_VERIFICATION_SECRET ||
      !env.M4NA_SESSIONS
    ) {
      return fail("M4NA authentication is not fully configured.");
    }

    const code = currentUrl.searchParams.get("code");
    const returnedState = currentUrl.searchParams.get("state");
    const oauthError = currentUrl.searchParams.get("error");

    if (oauthError) {
      return fail("WordPress authentication was not completed.");
    }

    if (!code || !returnedState) {
      return fail("The authentication response is incomplete.");
    }

    const cookieHeader = request.headers.get("Cookie") || "";

    const stateCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_oauth_state="));

    const originalState = stateCookie
      ? stateCookie.substring("m4na_oauth_state=".length)
      : "";

    if (
      !originalState ||
      originalState.length !== returnedState.length ||
      !/^[a-f0-9]{64}$/i.test(returnedState) ||
      originalState !== returnedState
    ) {
      return fail("Your authentication session expired or could not be verified.");
    }

    // Exchange authorization code.
    const tokenResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/moserver/token",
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
      console.error("M4NA token exchange failed:", tokenResponse.status);
      return fail("WordPress could not complete the authentication exchange.");
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return fail("WordPress did not return a valid access token.");
    }

    // Retrieve authenticated WordPress identity.
    const profileResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/moserver/resource",
      {
        headers: {
          "Authorization": `Bearer ${tokenData.access_token}`,
          "Accept": "application/json"
        }
      }
    );

    if (!profileResponse.ok) {
      console.error("M4NA profile request failed:", profileResponse.status);
      return fail("Unable to retrieve your WordPress account information.");
    }

    const wordpressProfile = await profileResponse.json();

    const email = String(wordpressProfile.email || "")
      .trim()
      .toLowerCase();

    if (!email || !email.includes("@")) {
      return fail("WordPress did not provide a valid member email address.");
    }

       // Verify current WordPress membership eligibility.
    const eligibilityResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`
        },
        body: JSON.stringify({ email })
      }
    );

    // TEMPORARY DIAGNOSTICS: never log secrets, tokens, or email addresses.
    let eligibility = null;
    let eligibilityJsonValid = false;

    try {
      eligibility = await eligibilityResponse.clone().json();
      eligibilityJsonValid = true;
    } catch {
      eligibilityJsonValid = false;
    }

    console.log("M4NA eligibility diagnostic:", JSON.stringify({
      http_status: eligibilityResponse.status,
      content_type: eligibilityResponse.headers.get("content-type"),
      valid_json: eligibilityJsonValid,
      wordpress_error_code:
        typeof eligibility?.code === "string"
          ? eligibility.code
          : null,
      wordpress_error_status:
        eligibility?.data?.status || null,
      eligible:
        typeof eligibility?.eligible === "boolean"
          ? eligibility.eligible
          : null,
      has_user_id: Boolean(eligibility?.user?.id)
    }));

    if (!eligibilityResponse.ok) {
      return fail(
        "Your WordPress membership is not currently eligible for reader access."
      );
    }

    if (
      !eligibilityJsonValid ||
      !eligibility?.eligible ||
      !eligibility.user?.id
    ) {
      return fail(
        "Your WordPress membership is not currently eligible for reader access."
      );
    }

    // Generate secure M4NA session.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const sessionData = {
      user: {
        id: String(eligibility.user.id),
        name: eligibility.user.name || "",
        email: eligibility.user.email || email
      },
      created_at: new Date().toISOString(),
      auth_provider: "wordpress"
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify(sessionData),
      { expirationTtl: 604800 }
    );

    // Clear OAuth state and establish M4NA session.
    const headers = new Headers(noCache);

    headers.set("Location", "/dashboard");
    headers.append("Set-Cookie", clearStateCookie);
    headers.append(
      "Set-Cookie",
      `m4na_session=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
    );

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error("M4NA OAuth callback error:", error);
    return fail("An unexpected authentication error occurred. Please try again.");
  }
}
