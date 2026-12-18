export async function onRequestPost({ request, env }) {
  const noCache = { "Cache-Control": "no-store" };

  const secretKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !secretKey) {
    return Response.json(
      { error: "Account service is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const cookie = (request.headers.get("Cookie") || "")
      .split(";")
      .map(v => v.trim())
      .find(v => v.startsWith("m4na_session="));

    const sessionId = cookie
      ? cookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/.test(sessionId)) {
      return Response.json(
        { error: "Please sign in again." },
        { status: 401, headers: noCache }
      );
    }

    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return Response.json(
        { error: "Your session has expired." },
        { status: 401, headers: noCache }
      );
    }

    const session = JSON.parse(sessionData);
    const userId = session.user?.id;

    if (!userId) {
      return Response.json(
        { error: "Invalid member session." },
        { status: 401, headers: noCache }
      );
    }

    const body = await request.json();
    const displayName = String(body.display_name || "").trim();

    if (displayName.length < 2 || displayName.length > 80) {
      return Response.json(
        { error: "Display name must contain 2–80 characters." },
        { status: 400, headers: noCache }
      );
    }

    const headers = {
      apikey: secretKey,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    };

    if (!env.SUPABASE_SECRET_KEY) {
      headers.Authorization = `Bearer ${secretKey}`;
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const response = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}&status=eq.active`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          display_name: displayName
        })
      }
    );

    if (!response.ok) {
      console.error("Profile update failed:", await response.text());

      return Response.json(
        { error: "Unable to update your profile." },
        { status: 500, headers: noCache }
      );
    }

    const updated = await response.json();

    if (!updated.length) {
      return Response.json(
        { error: "Active member profile was not found." },
        { status: 404, headers: noCache }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Your display name has been updated."
      },
      { status: 200, headers: noCache }
    );

  } catch (error) {
    console.error("Profile update error:", error);

    return Response.json(
      { error: "An unexpected error occurred." },
      { status: 500, headers: noCache }
    );
  }
}
