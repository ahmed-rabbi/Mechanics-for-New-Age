export async function onRequestGet({ request, env }) {
  const SESSION_TTL = 90 * 24 * 60 * 60;

  const cookieHeader = request.headers.get("Cookie") || "";

  const sessionCookie = cookieHeader
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("m4na_session="));

  const sessionId = sessionCookie
    ? sessionCookie.substring("m4na_session=".length)
    : "";

  const clearSessionCookie =
    "m4na_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

  function unauthenticated() {
    return Response.json(
      { authenticated: false },
      {
        status: 401,
        headers: {
          "Set-Cookie": clearSessionCookie,
          "Cache-Control": "no-store"
        }
      }
    );
  }

  if (!/^[a-f0-9]{64}$/.test(sessionId)) {
    return Response.json(
      { authenticated: false },
      { status: 401 }
    );
  }

  const supabaseSecret =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY;

  if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseSecret) {
    return Response.json(
      { error: "M4NA authentication is not configured." },
      { status: 503 }
    );
  }

  try {
    // 1. Retrieve existing session.
    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return unauthenticated();
    }

    const session = JSON.parse(sessionData);
    const userId = session.user?.id;

    if (!userId || !session.user?.wordpress_user_id) {
      await env.M4NA_SESSIONS.delete("session:" + sessionId);
      return unauthenticated();
    }

    // 2. Verify central membership remains active.
    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const profileUrl =
      supabaseUrl +
      "/rest/v1/m4na_member_profiles" +
      "?user_id=eq." +
      encodeURIComponent(userId) +
      "&select=user_id,wordpress_user_id,display_name,email,status";

    const headers = {
      "apikey": supabaseSecret,
      "Accept": "application/json"
    };

    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      headers.Authorization = "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY;
    }

    const profileResponse = await fetch(profileUrl, { headers });

    if (!profileResponse.ok) {
      console.error(
        "M4NA member status check failed:",
        profileResponse.status,
        await profileResponse.text()
      );

      return Response.json(
        { error: "Unable to verify member status." },
        {
          status: 503,
          headers: { "Cache-Control": "no-store" }
        }
      );
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    if (
      !profile ||
      profile.status !== "active" ||
      String(profile.wordpress_user_id) !==
        String(session.user.wordpress_user_id)
    ) {
      await env.M4NA_SESSIONS.delete("session:" + sessionId);
      return unauthenticated();
    }

    // 3. Renew the 90-day session after successful verification.
    const now = Date.now();

    const refreshedSession = {
      user: {
        id: profile.user_id,
        wordpress_user_id: profile.wordpress_user_id,
        name: profile.display_name || "",
        email: profile.email || ""
      },
      createdAt: session.createdAt || now,
      lastRenewedAt: now
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,
      JSON.stringify(refreshedSession),
      {
        expirationTtl: SESSION_TTL
      }
    );

    // 4. Refresh the browser cookie.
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
        headers: {
          "Set-Cookie":
            "m4na_session=" + sessionId +
            "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + SESSION_TTL,
          "Cache-Control": "no-store"
        }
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
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
