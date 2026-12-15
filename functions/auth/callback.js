export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const requestUrl = new URL(request.url);

  const allowedHosts = [
    "m4na-research.pages.dev",
    "research-paper-001-install.m4na-research.pages.dev"
  ];

  const SESSION_TTL = 7 * 24 * 60 * 60;

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  const clearReturnCookie =
    "m4na_oauth_return=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  function errorResponse(message, status = 400) {
    return new Response(message, {
      status,
      headers: {
        "Set-Cookie": clearStateCookie,
        "Cache-Control": "no-store"
      }
    });
  }

  function secureCompare(a, b) {
    if (
      typeof a !== "string" ||
      typeof b !== "string" ||
      !a ||
      a.length !== b.length
    ) {
      return false;
    }

    let difference = 0;

    for (let i = 0; i < a.length; i++) {
      difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return difference === 0;
  }

  function getCookie(name) {
    const cookies = request.headers.get("Cookie") || "";

    const item = cookies
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith(name + "="));

    return item ? item.substring(name.length + 1) : "";
  }

  function getSafeReturnPath() {
    const saved = getCookie("m4na_oauth_return");

    if (!saved) return "/";

    try {
      const decoded = decodeURIComponent(saved);
      const parsed = new URL(decoded, requestUrl.origin);

      if (
        parsed.origin === requestUrl.origin &&
        decoded.startsWith("/") &&
        !decoded.startsWith("//") &&
        !decoded.includes("\\")
      ) {
        return parsed.pathname + parsed.search + parsed.hash;
      }
    } catch {
      return "/";
    }

    return "/";
  }

  try {
    if (!allowedHosts.includes(requestUrl.hostname)) {
      return new Response("Invalid authentication host.", {
        status: 403
      });
    }

    if (
      !env.MINIORANGE_CLIENT_ID ||
      !env.MINIORANGE_CLIENT_SECRET ||
      !env.M4NA_SESSIONS
    ) {
      return errorResponse(
        "M4NA authentication configuration is incomplete.",
        503
      );
    }

    const redirectUri = requestUrl.origin + "/auth/callback";

    const code = requestUrl.searchParams.get("code");
    const returnedState = requestUrl.searchParams.get("state");

    const savedState = getCookie("m4na_oauth_state");

    if (!secureCompare(savedState, returnedState)) {
      return errorResponse(
        "Login verification failed. Please try again."
      );
    }

    if (!code) {
      return errorResponse(
        "WordPress authorization code was not received."
      );
    }

    // 1. Exchange authorization code with WordPress.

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
        "WordPress token exchange failed:",
        tokenResponse.status
      );

      return errorResponse(
        "WordPress login verification failed.",
        502
      );
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return errorResponse(
        "WordPress did not provide an access token.",
        502
      );
    }

    // 2. Retrieve authenticated WordPress account.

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
        "Unable to verify your WordPress account.",
        502
      );
    }

    const profile = await profileResponse.json();

    const wordpressUserId = Number(profile?.id);

    if (
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0
    ) {
      return errorResponse(
        "The WordPress account information is incomplete.",
        502
      );
    }

    // 3. Member information.

    const memberName = String(
      profile.display_name ||
      profile.name ||
      profile.user_nicename ||
      profile.username ||
      "M4NA Member"
    ).trim();

    const memberEmail = String(
      profile.email || ""
    ).trim().toLowerCase();

    // 4. Create independent Cloudflare KV session.

    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const session = {
      user: {
        id: String(wordpressUserId),
        wordpress_user_id: wordpressUserId,
        name: memberName,
        email: memberEmail,
        provider: "wordpress"
      },
      createdAt: Date.now()
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify(session),
      {
        expirationTtl: SESSION_TTL
      }
    );

    // 5. Return member to originally requested publication.

    const returnPath = getSafeReturnPath();

    const headers = new Headers();

    headers.set(
      "Location",
      new URL(returnPath, requestUrl.origin).toString()
    );

    headers.append(
      "Set-Cookie",
      "m4na_session=" + sessionId +
      "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" +
      SESSION_TTL
    );

    headers.append("Set-Cookie", clearStateCookie);
    headers.append("Set-Cookie", clearReturnCookie);

    headers.set("Cache-Control", "no-store");

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error(
      "M4NA WordPress authentication error:",
      error.message
    );

    return errorResponse(
      "An authentication error occurred.",
      500
    );
  }
}
