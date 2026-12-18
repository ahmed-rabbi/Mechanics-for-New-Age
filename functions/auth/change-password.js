export async function onRequestPost({ request, env }) {
  const noCache = { "Cache-Control": "no-store" };

  const secretKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  if (
    !env.M4NA_SESSIONS ||
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !secretKey
  ) {
    return Response.json(
      { error: "Account service is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const origin = request.headers.get("Origin");
    const allowedOrigins = [
      "https://classical-book-363-preview.m4na-research.pages.dev",
      "https://m4na-research.pages.dev",
      "https://mechanicsfornewage.com",
      "https://www.mechanicsfornewage.com"
    ];

    if (!origin || !allowedOrigins.includes(origin)) {
      return Response.json(
        { error: "Unauthorized request." },
        { status: 403, headers: noCache }
      );
    }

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
    const user = session.user || {};

    if (!user.id || !user.email) {
      return Response.json(
        { error: "Invalid member session." },
        { status: 401, headers: noCache }
      );
    }

    const body = await request.json();
    const currentPassword = body.current_password;
    const newPassword = body.new_password;

    if (
      typeof currentPassword !== "string" ||
      !currentPassword ||
      typeof newPassword !== "string"
    ) {
      return Response.json(
        { error: "Please enter both passwords." },
        { status: 400, headers: noCache }
      );
    }

    if (
      newPassword.length < 8 ||
      newPassword.length > 72 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      return Response.json(
        {
          error:
            "New password must contain at least 8 characters, including uppercase, lowercase and a number."
        },
        { status: 400, headers: noCache }
      );
    }

    if (currentPassword === newPassword) {
      return Response.json(
        { error: "Choose a password different from your current one." },
        { status: 400, headers: noCache }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // Confirm that the member is still active.
    const adminHeaders = {
      apikey: secretKey
    };

    if (!env.SUPABASE_SECRET_KEY) {
      adminHeaders.Authorization = `Bearer ${secretKey}`;
    }

    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(user.id)}` +
      `&status=eq.active&select=user_id`,
      { headers: adminHeaders }
    );

    if (!profileResponse.ok) {
      return Response.json(
        { error: "Unable to verify your M4NA membership." },
        { status: 500, headers: noCache }
      );
    }

    const profiles = await profileResponse.json();

    if (!profiles.length) {
      return Response.json(
        { error: "Your M4NA account is not active." },
        { status: 403, headers: noCache }
      );
    }

    // Verify the current password with Supabase Auth.
    const loginResponse = await fetch(
      `${supabaseUrl}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: env.SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({
          email: user.email,
          password: currentPassword
        })
      }
    );

    if (!loginResponse.ok) {
      return Response.json(
        { error: "Your current password is incorrect." },
        { status: 401, headers: noCache }
      );
    }

    const authData = await loginResponse.json();

    if (
      !authData.access_token ||
      !authData.user ||
      authData.user.id !== user.id
    ) {
      return Response.json(
        { error: "Account verification failed." },
        { status: 401, headers: noCache }
      );
    }

    // Update the password using the verified member token.
    const updateResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          apikey: env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${authData.access_token}`
        },
        body: JSON.stringify({
          password: newPassword
        })
      }
    );

    if (!updateResponse.ok) {
      console.error(
        "M4NA password update failed:",
        await updateResponse.text()
      );

      return Response.json(
        { error: "Unable to change your password. Please try again." },
        { status: 400, headers: noCache }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Your M4NA password has been changed successfully."
      },
      { status: 200, headers: noCache }
    );

  } catch (error) {
    console.error("M4NA password change error:", error);

    return Response.json(
      { error: "An unexpected error occurred." },
      { status: 500, headers: noCache }
    );
  }
}
