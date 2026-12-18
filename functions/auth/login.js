export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const clientId = env.MINIORANGE_CLIENT_ID;

  const redirectUri =
    "https://classical-book-363-preview.m4na-research.pages.dev/auth/callback";

  const noCache = {
    "Cache-Control": "no-store"
  };

  if (!clientId) {
    return new Response(
      "Login is not configured yet. Please contact the administrator.",
      {
        status: 503,
        headers: noCache
      }
    );
  }

  try {
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const state = Array.from(randomBytes)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    const authorizationUrl = new URL(
      "/wp-json/moserver/authorize",
      wordpressUrl
    );

    authorizationUrl.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: "profile email",
      state: state
    }).toString();

    const cookieValue =
      "m4na_oauth_state=" + state +
      "; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=600";

    const responseHeaders = new Headers();

    responseHeaders.set(
      "Location",
      authorizationUrl.toString()
    );

    responseHeaders.set(
      "Set-Cookie",
      cookieValue
    );

    responseHeaders.set(
      "Cache-Control",
      "no-store"
    );

    return new Response(null, {
      status: 302,
      headers: responseHeaders
    });

  } catch (error) {
    console.error(
      "M4NA login initiation error:",
      error.message
    );

    return new Response(
      "Unable to initiate M4NA login. Please try again.",
      {
        status: 500,
        headers: noCache
      }
    );
  }
}
