export async function onRequestGet({ request, env }) {
  const cookieHeader = request.headers.get("Cookie") || "";

  const cookie = cookieHeader
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("m4na_session="));

  const sessionId = cookie
    ? cookie.substring("m4na_session=".length)
    : "";

  const unauthorized = () =>
    Response.json(
      { authenticated: false },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" }
      }
    );

  if (
    !env.M4NA_SESSIONS ||
    !/^[a-f0-9]{64}$/i.test(sessionId)
  ) {
    return unauthorized();
  }

  try {
    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return unauthorized();
    }

    const session = JSON.parse(sessionData);
    const user = session?.user;

    const wordpressUserId =
      Number(user?.wordpress_user_id);

    if (
      user?.provider !== "wordpress" ||
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      String(user.id) !== String(wordpressUserId)
    ) {
      await env.M4NA_SESSIONS.delete(
        "session:" + sessionId
      );

      return unauthorized();
    }

    return Response.json(
      {
        authenticated: true,
        user: {
          id: String(wordpressUserId),
          wordpress_user_id: wordpressUserId,
          name: user.name || "",
          email: user.email || "",
          provider: "wordpress"
        }
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("M4NA session verification error:", error.message);

    return Response.json(
      { error: "Session verification failed." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
