export async function onRequestGet({ request, env }) {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  function respond(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers
    });
  }

  try {
    if (!env.M4NA_SESSIONS) {
      return respond({
        authenticated: false,
        error: "Session service unavailable"
      }, 503);
    }

    const cookieHeader =
      request.headers.get("Cookie") || "";

    const cookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    const sessionId = cookie
      ? cookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return respond({ authenticated: false });
    }

    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return respond({ authenticated: false });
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

      return respond({ authenticated: false });
    }

    return respond({
      authenticated: true,
      user: {
        id: String(wordpressUserId),
        wordpress_user_id: wordpressUserId,
        name: user.name || "M4NA Member",
        email: user.email || "",
        provider: "wordpress"
      }
    });

  } catch (error) {
    console.error(
      "M4NA session verification error:",
      error.message
    );

    return respond({
      authenticated: false,
      error: "Session verification failed"
    }, 500);
  }
}
