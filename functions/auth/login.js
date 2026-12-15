export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const clientId = env.MINIORANGE_CLIENT_ID;
  const clientSecret = env.MINIORANGE_CLIENT_SECRET;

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

  if (!clientId || !clientSecret) {
    return new Response(
      "Login configuration is incomplete.",
      { status: 503 }
    );
  }

  // Accept only a safe, same-site return path.
  const requestedReturn = requestUrl.searchParams.get("return_to") || "/";

  let returnTo = "/";

  try {
    const parsed = new URL(requestedReturn, requestUrl.origin);

    if (
      parsed.origin === requestUrl.origin &&
      requestedReturn.startsWith("/") &&
      !requestedReturn.startsWith("//") &&
      !requestedReturn.includes("\\")
    ) {
      returnTo = parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {
    returnTo = "/";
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
    state
  }).toString();

  const headers = new Headers();

  headers.set("Location", authorizationUrl.toString());

  headers.append(
    "Set-Cookie",
    "m4na_oauth_state=" + state +
    "; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=600"
  );

  headers.append(
    "Set-Cookie",
    "m4na_oauth_return=" + encodeURIComponent(returnTo) +
    "; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=600"
  );

  headers.set("Cache-Control", "no-store");

  return new Response(null, {
    status: 302,
    headers
  });
}
