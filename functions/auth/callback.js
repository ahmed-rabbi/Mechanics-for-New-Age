export async function onRequestGet({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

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
      console.error("M4NA diagnostic: Missing required configuration.");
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

    let returnTo = "/dashboard";

    const storedDestination = await env.M4NA_SESSIONS.get(
      "oauth_state:" + returnedState
    );

    await env.M4NA_SESSIONS.delete(
      "oauth_state:" + returnedState
    );

    if (storedDestination) {
      try {
        const destination = new URL(
          storedDestination,
          currentUrl.origin
        );

        if (
          destination.origin === currentUrl.origin &&
          storedDestination.startsWith("/") &&
          !storedDestination.startsWith("//") &&
          !storedDestination.includes("\\")
        ) {
          returnTo =
            destination.pathname +
            destination.search +
            destination.hash;
        }
      } catch {
        returnTo = "/dashboard";
      }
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
      console.error(
        "M4NA diagnostic: Token exchange HTTP status:",
        tokenResponse.status
      );
      return fail("WordPress could not complete the authentication exchange.");
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      console.error(
        "M4NA diagnostic: Token response keys:",
        Object.keys(tokenData)
      );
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
      console.error(
        "M4NA diagnostic: Profile HTTP status:",
        profileResponse.status
      );
      return fail("Unable to retrieve your WordPress account information.");
    }

    const wordpressProfile = await profileResponse.json();

    // Log field names only, never personal values.
    console.log(
      "M4NA diagnostic: WordPress profile field names:",
      Object.keys(wordpressProfile)
    );

    const email = String(wordpressProfile.email || "")
      .trim()
      .toLowerCase();

    console.log(
      "M4NA diagnostic: Standard email field present:",
      Boolean(email)
    );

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

        console.log(
      "M4NA diagnostic: Eligibility HTTP status:",
      eligibilityResponse.status
    );

    if (!eligibilityResponse.ok) {
      const responseText = await eligibilityResponse.text();

      let errorBody = {};

      try {
        errorBody = JSON.parse(responseText);
      } catch {
        // The response was not JSON.
      }

      console.error(
        "M4NA diagnostic: Eligibility rejection details:",
        {
          httpStatus: eligibilityResponse.status,
          contentType: eligibilityResponse.headers.get("content-type") || "unknown",
          errorCode: errorBody.code || "unknown",
          responseStatus: errorBody.data?.status || "unknown",
          eligibilityReason: errorBody.reason || "unknown",
          responseLength: responseText.length,
          responseType: responseText.trim().startsWith("<")
            ? "HTML"
            : responseText.trim().startsWith("{")
              ? "JSON"
              : "Other"
        }
      );

      return fail(
        "Your WordPress membership is not currently eligible for reader access."
      );
    }

    const eligibility = await eligibilityResponse.json();

    // Log response structure only, not member information.
    console.log(
      "M4NA diagnostic: Eligibility response field names:",
      Object.keys(eligibility)
    );

    console.log(
      "M4NA diagnostic: Eligible flag:",
      eligibility.eligible === true
    );

    console.log(
      "M4NA diagnostic: User ID present:",
      Boolean(eligibility.user?.id)
    );

    if (!eligibility.eligible || !eligibility.user?.id) {
      return fail("Your WordPress membership is not currently eligible for reader access.");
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
      "M4NA diagnostic: Callback exception:",
      error?.message || "Unknown error"
    );
    return fail("An unexpected authentication error occurred. Please try again.");
  }
}
