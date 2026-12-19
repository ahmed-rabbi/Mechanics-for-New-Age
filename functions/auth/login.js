export async function onRequestGet({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  if (
    !env.MINIORANGE_CLIENT_ID ||
    !env.M4NA_SESSIONS
  ) {
    return Response.json(
      { error: "M4NA login is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const wordpressUrl = "https://mechanicsfornewage.com";

    const currentUrl = new URL(request.url);
    const redirectUri = `${currentUrl.origin}/auth/callback`;

    // Accept only safe, same-site relative destinations.
    let returnTo = "/dashboard";

    const requestedDestination =
      currentUrl.searchParams.get("return_to");

    if (requestedDestination) {
      try {
        const destination = new URL(
          requestedDestination,
          currentUrl.origin
        );

        if (
          destination.origin === currentUrl.origin &&
          requestedDestination.startsWith("/") &&
          !requestedDestination.startsWith("//") &&
          !requestedDestination.includes("\\")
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

    // Generate cryptographically secure OAuth state.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const state = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    // Store destination securely in existing Cloudflare KV.
    await env.M4NA_SESSIONS.put(
      "oauth_state:" + state,
      returnTo,
      { expirationTtl: 600 }
    );

    // Build the miniOrange authorization request.
    const authorizationUrl = new URL(
      `${wordpressUrl}/wp-json/moserver/authorize`
    );

    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set(
      "client_id",
      env.MINIORANGE_CLIENT_ID
    );
    authorizationUrl.searchParams.set(
      "redirect_uri",
      redirectUri
    );
    authorizationUrl.searchParams.set(
      "scope",
      "openid profile email"
    );
    authorizationUrl.searchParams.set("state", state);

    return new Response(null, {
      status: 302,
      headers: {
        ...noCache,
        "Location": authorizationUrl.toString(),
        "Set-Cookie":
          `m4na_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=600`
      }
    });

  } catch (error) {
    console.error("M4NA OAuth initiation error:", error);

    return Response.json(
      { error: "Unable to start M4NA sign-in." },
      { status: 500, headers: noCache }
    );
  }
}
