export async function onRequestGet({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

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

  if (!sessionId) {
    return Response.json(
      { authenticated: false },
      { status: 401, headers: noCache }
    );
  }

  if (
    !env.M4NA_SESSIONS ||
    !env.M4NA_WP_VERIFICATION_SECRET
  ) {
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

    if (!email) {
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

    // Recheck current WordPress/wpForo eligibility.
    const verificationResponse = await fetch(
      "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization":
            `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`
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
        "M4NA WordPress verification failed:",
        verificationResponse.status
      );

      return Response.json(
        { error: "Unable to verify current membership." },
        { status: 503, headers: noCache }
      );
    }

    const result = await verificationResponse.json();

    if (!result.eligible || !result.user?.id) {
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

    // Return the current authoritative WordPress identity.
    return Response.json(
      {
        authenticated: true,
        user: {
          id: String(result.user.id),
          name: result.user.name || "",
          email: result.user.email || email
        }
      },
      { headers: noCache }
    );

  } catch (error) {
    console.error("M4NA session verification error:", error);

    return Response.json(
      {
        authenticated: false,
        error: "Session verification failed."
      },
      { status: 503, headers: noCache }
    );
  }
}
