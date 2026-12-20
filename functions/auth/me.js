export async function onRequestGet({ request, env }) {
  const noCache = { "Cache-Control": "no-store" };

  const clearCookie =
    "m4na_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

  const cookieHeader = request.headers.get("Cookie") || "";

  const sessionCookie = cookieHeader
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("m4na_session="));

  const sessionId = sessionCookie
    ? sessionCookie.substring("m4na_session=".length)
    : "";

  if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
    return Response.json(
      { authenticated: false },
      { status: 401, headers: noCache }
    );
  }

  if (!env.M4NA_SESSIONS || !env.M4NA_WP_VERIFICATION_SECRET) {
    return Response.json(
      { error: "M4NA authentication is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const sessionKey = "session:" + sessionId;

    const sessionData = await env.M4NA_SESSIONS.get(sessionKey);

    if (!sessionData) {
      return Response.json(
        { authenticated: false },
        { status: 401, headers: noCache }
      );
    }

    const session = JSON.parse(sessionData);

    const email = String(session.user?.email || "")
      .trim()
      .toLowerCase();

    const wordpressUserId = String(
      session.user?.wordpress_user_id || ""
    );

    if (
      session.auth_provider !== "wordpress" ||
      !email ||
      !wordpressUserId ||
      String(session.user?.id || "") !== wordpressUserId
    ) {
      await env.M4NA_SESSIONS.delete(sessionKey);

      return Response.json(
        { authenticated: false },
        {
          status: 401,
          headers: {
            ...noCache,
            "Set-Cookie": clearCookie
          }
        }
      );
    }

    // Verify current membership with the official WordPress authority.
    const verificationResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization":
            `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`,
          "Accept": "application/json"
        },
        body: JSON.stringify({ email })
      }
    );

    if (verificationResponse.status === 403) {
      await env.M4NA_SESSIONS.delete(sessionKey);

      return Response.json(
        { authenticated: false },
        {
          status: 401,
          headers: {
            ...noCache,
            "Set-Cookie": clearCookie
          }
        }
      );
    }

    if (!verificationResponse.ok) {
      console.error(
        "M4NA WordPress verification status:",
        verificationResponse.status
      );

      return Response.json(
        { error: "Unable to verify current membership." },
        { status: 503, headers: noCache }
      );
    }

    const result = await verificationResponse.json();

    const verifiedEmail = String(result.user?.email || "")
      .trim()
      .toLowerCase();

    const verifiedUserId = String(result.user?.id || "");

    if (
      result.eligible !== true ||
      verifiedUserId !== wordpressUserId ||
      verifiedEmail !== email
    ) {
      await env.M4NA_SESSIONS.delete(sessionKey);

      return Response.json(
        { authenticated: false },
        {
          status: 401,
          headers: {
            ...noCache,
            "Set-Cookie": clearCookie
          }
        }
      );
    }

    return Response.json(
      {
        authenticated: true,
        user: {
          id: wordpressUserId,
          name: result.user.name || session.user.name || "",
          email: verifiedEmail
        }
      },
      { headers: noCache }
    );

  } catch (error) {
    console.error(
      "M4NA session verification error:",
      error?.message || "Unknown error"
    );

    return Response.json(
      {
        authenticated: false,
        error: "Session verification failed."
      },
      { status: 503, headers: noCache }
    );
  }
}
