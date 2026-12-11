```javascript
export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const clientId = env.MINIORANGE_CLIENT_ID;

  // TEMPORARY PREVIEW DIAGNOSTIC
  return Response.json(
    {
      diagnostic: true,
      hasClientId: Boolean(env.MINIORANGE_CLIENT_ID),
      hasClientSecret: Boolean(env.MINIORANGE_CLIENT_SECRET),
      availableBindings: Object.keys(env || {})
    },
    {
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );

  // NORMAL OAUTH LOGIN — temporarily inactive during diagnosis.

  const redirectUri =
    "https://research-paper-001-install.m4na-research.pages.dev/auth/callback";

  if (!clientId) {
    return new Response(
      "Login is not configured yet. Please contact the administrator.",
      { status: 503 }
    );
  }

  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);

  const state = Array.from(randomBytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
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

  return new Response(null, {
    status: 302,
    headers: {
      "Location": authorizationUrl.toString(),
      "Set-Cookie":
        `m4na_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=600`,
      "Cache-Control": "no-store"
    }
  });
}
```
