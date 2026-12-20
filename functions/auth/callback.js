export async function onRequestGet({ request, env }) {
  const noCache = { "Cache-Control": "no-store" };
  const wordpressUrl = "https://mechanicsfornewage.com";
  const currentUrl = new URL(request.url);
  const redirectUri = `${currentUrl.origin}/auth/callback`;

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  function fail(message, status = 401) {
    return new Response(
      `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M4NA Sign-in</title>
</head>
<body style="font-family:Arial;text-align:center;padding:60px;color:#26321b">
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
    // 1. Check required configuration.
    if (
      !env.MINIORANGE_CLIENT_ID ||
      !env.MINIORANGE_CLIENT_SECRET ||
      !env.M4NA_WP_VERIFICATION_SECRET ||
      !env.M4NA_SESSIONS
    ) {
      return fail("M4NA authentication is not fully configured.", 503);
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

    // 2. Verify OAuth state against the browser cookie.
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
      savedState !== returnedState
    ) {
      return fail("Your authentication session expired or could not be verified.");
    }

    // 3. Retrieve the requested destination saved at login initiation.
    const returnKey = `oauth_state:${returnedState}`;
    const savedReturn = await env.M4NA_SESSIONS.get(returnKey);

    if (!savedReturn) {
      return fail("Your login session expired. Please try again.");
    }

    await env.M4NA_SESSIONS.delete(returnKey);

    const returnTo =
      savedReturn.startsWith("/") &&
      !savedReturn.startsWith("//") &&
      !savedReturn.includes("\\")
        ? savedReturn
        : "/dashboard";

    // 4. Exchange the WordPress authorization code.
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
      console.error("M4NA token exchange status:", tokenResponse.status);
      return fail("WordPress could not complete the authentication exchange.", 502);
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return fail("WordPress did not return a valid access token.", 502);
    }

    // 5. Retrieve the authenticated WordPress user.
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
      console.error("M4NA WordPress profile status:", profileResponse.status);
      return fail("Unable to retrieve your WordPress account information.", 502);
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
      return fail("WordPress did not provide a valid member identity.", 502);
    }

    // 6. Verify membership through the official WordPress eligibility endpoint.
    const eligibilityResponse = await fetch(
      wordpressUrl + "/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`,
          "Accept": "application/json"
        },
        body: JSON.stringify({ email })
      }
    );

    if (!eligibilityResponse.ok) {
      console.error("M4NA eligibility status:", eligibilityResponse.status);
      return fail("Your WordPress membership is not currently eligible for reader access.", 403);
    }

    const eligibility = await eligibilityResponse.json();

    const verifiedEmail = String(eligibility.user?.email || "")
      .trim()
      .toLowerCase();

    const verifiedWordPressId = String(eligibility.user?.id || "");

    if (
      eligibility.eligible !== true ||
      !eligibility.user ||
      verifiedEmail !== email ||
      verifiedWordPressId !== String(wordpressUserId)
    ) {
      return fail("Your WordPress membership could not be verified.", 403);
    }

    // 7. Create the M4NA session using WordPress identity only.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const now = new Date().toISOString();

    const sessionData = {
      user: {
        id: String(wordpressUserId),
        wordpress_user_id: wordpressUserId,
        name: String(
          wordpressProfile?.display_name ||
          wordpressProfile?.name ||
          email
        ),
        email: verifiedEmail
      },
      auth_provider: "wordpress",
      created_at: now,
      createdAt: Date.now()
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify(sessionData),
      { expirationTtl: 604800 }
    );

    // 8. Complete login and redirect to the requested page.
    const headers = new Headers(noCache);

    headers.set("Location", returnTo);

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
    console.error(
      "M4NA callback error:",
      error?.message || "Unknown error"
    );

    return fail(
      "An unexpected authentication error occurred. Please try again.",
      500
    );
  }
}
