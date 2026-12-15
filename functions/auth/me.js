export async function onRequestGet({ request, env }) {
  const cookieHeader = request.headers.get("Cookie") || "";

  const sessionCookie = cookieHeader
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("m4na_session="));

  const sessionId = sessionCookie
    ? sessionCookie.substring("m4na_session=".length)
    : "";

  const noCache = {
    "Cache-Control": "no-store"
  };

  if (!sessionId) {
    return Response.json(
      { authenticated: false },
      { status: 401, headers: noCache }
    );
  }

  // Support new Supabase Secret Key and legacy Service Role Key.
  const secretKey = env.SUPABASE_SECRET_KEY || "";
  const legacyKey = env.SUPABASE_SERVICE_ROLE_KEY || "";
  const apiKey = secretKey || legacyKey;

  if (
    !env.M4NA_SESSIONS ||
    !env.SUPABASE_URL ||
    !apiKey
  ) {
    return Response.json(
      { error: "M4NA authentication is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return Response.json(
        { authenticated: false },
        { status: 401, headers: noCache }
      );
    }

    const session = JSON.parse(sessionData);
    const userId = session.user?.id;

    if (!userId) {
      throw new Error("Invalid session data.");
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // Prepare Supabase authentication headers.
    const headers = {
      "apikey": apiKey
    };

    // Legacy JWT-based keys require Authorization.
    // New sb_secret keys must NOT be sent as Bearer tokens.
    if (!secretKey && legacyKey) {
      headers["Authorization"] = `Bearer ${legacyKey}`;
    }

    // Verify the member's current status.
    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,display_name,email,status`,
      {
        method: "GET",
        headers
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "M4NA member status check failed:",
        await profileResponse.text()
      );

      return Response.json(
        { error: "Unable to verify member status." },
        { status: 503, headers: noCache }
      );
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    // Reject suspended, banned, or removed members.
    if (!profile || profile.status !== "active") {
      await env.M4NA_SESSIONS.delete(
        "session:" + sessionId
      );

      return Response.json(
        { authenticated: false },
        {
          status: 401,
          headers: {
            ...noCache,
            "Set-Cookie":
              "m4na_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
          }
        }
      );
    }

    return Response.json(
      {
        authenticated: true,
        user: {
          id: profile.user_id,
          name: profile.display_name || "",
          email: profile.email || ""
        }
      },
      {
        headers: noCache
      }
    );

  } catch (error) {
    console.error("M4NA session lookup error:", error);

    return Response.json(
      {
        authenticated: false,
        error: "Session verification failed."
      },
      {
        status: 500,
        headers: noCache
      }
    );
  }
}
