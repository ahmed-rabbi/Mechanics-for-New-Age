export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed." },
      { status: 405 }
    );
  }

   if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !(env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY) ||
    !env.M4NA_SESSIONS
  ) {
    return Response.json(
      { error: "M4NA authentication is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const accessToken = body.access_token;

    if (
      typeof accessToken !== "string" ||
      accessToken.length < 20 ||
      accessToken.length > 8192
    ) {
      return Response.json(
        { error: "A valid verification session is required." },
        { status: 400 }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // 1. Verify the Supabase access token with Supabase Auth.
    const authResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          "apikey": env.SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return Response.json(
        { error: "Email verification could not be confirmed." },
        { status: 401 }
      );
    }

    const authUser = await authResponse.json();

    // 2. Require verified email.
    if (!authUser.email_confirmed_at) {
      return Response.json(
        { error: "Please verify your email address first." },
        { status: 403 }
      );
    }

    const userId = authUser.id;
    const email = (authUser.email || "").trim().toLowerCase();

    if (!userId || !email) {
      return Response.json(
        { error: "Your verified account information is incomplete." },
        { status: 400 }
      );
    }

    // 3. Prepare the profile lookup.
    const profileUrl =
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,display_name,email,status`;

    // 4. Prepare secure Supabase server-side headers.
    const supabaseSecret =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY;

    const serviceHeaders = {
      "apikey": supabaseSecret
    };

    // Legacy service-role keys are JWTs and require a Bearer header.
    // New sb_secret keys are used through the apikey header.
    if (!env.SUPABASE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY) {
      serviceHeaders.Authorization =
        `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`;
    }

    // 5. Retrieve the existing member profile.
    let profileResponse = await fetch(profileUrl, {
      headers: serviceHeaders
    });

    if (!profileResponse.ok) {
      console.error(
        "M4NA profile lookup failed:",
        await profileResponse.text()
      );

      return Response.json(
        { error: "Your member profile could not be checked." },
        { status: 500 }
      );
    }

    let profiles = await profileResponse.json();
    let profile = profiles[0] || null;

  // 6. Automatically create a profile if it does not exist.
    if (!profile) {
      const metadata = authUser.user_metadata || {};

      const displayName =
        typeof metadata.display_name === "string" &&
        metadata.display_name.trim()
          ? metadata.display_name.trim()
          : email;

      const createResponse = await fetch(
        `${supabaseUrl}/rest/v1/m4na_member_profiles?on_conflict=user_id`,
        {
          method: "POST",
          headers: {
            ...serviceHeaders,
            "Content-Type": "application/json",
            "Prefer": "resolution=ignore-duplicates,return=representation"
          },
          body: JSON.stringify({
            user_id: userId,
            email: email,
            display_name: displayName,
            status: "active"
          })
        }
      );

      if (!createResponse.ok) {
        console.error(
          "M4NA profile creation failed:",
          await createResponse.text()
        );
      }

      // 6. Retrieve the profile again.
      // This also handles a simultaneous profile creation request.
      profileResponse = await fetch(profileUrl, {
        headers: serviceHeaders
      });

      if (!profileResponse.ok) {
        console.error(
          "M4NA profile recheck failed:",
          await profileResponse.text()
        );

        return Response.json(
          { error: "Your member profile could not be confirmed." },
          { status: 500 }
        );
      }

      profiles = await profileResponse.json();
      profile = profiles[0] || null;

      if (!profile) {
        return Response.json(
          {
            error: "Your M4NA member profile could not be created. Please contact the administrator."
          },
          { status: 500 }
        );
      }
    }
    // Ensure the central profile belongs to the verified email.
    if (
      typeof profile.email !== "string" ||
      profile.email.trim().toLowerCase() !== email
    ) {
      return Response.json(
        {
          error: "Your verified email does not match your M4NA member profile."
        },
        { status: 403 }
      );
    }
    // 7. Preserve existing account moderation.
    if (profile.status !== "active") {
      return Response.json(
        {
          error: "Your M4NA account is currently suspended or banned. Please contact the administrator."
        },
        { status: 403 }
      );
    }

    const displayName =
      typeof profile.display_name === "string"
        ? profile.display_name.trim()
        : "";

    if (!displayName) {
      return Response.json(
        {
          error: "Your M4NA display name is missing. Please contact the administrator."
        },
        { status: 403 }
      );
    }

    // 8. Generate a secure random session identifier.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

   const sessionUser = {
  id: userId,
  name: displayName,
  email: email
};

    // 9. Store the session for seven days.
    await env.M4NA_SESSIONS.put(
      `session:${sessionId}`,
      JSON.stringify({
        user: sessionUser,
        createdAt: new Date().toISOString()
      }),
      { expirationTtl: 604800 }
    );

    // 10. Complete authentication.
    return Response.json(
      {
        success: true,
        message: "M4NA authentication completed."
      },
      {
        status: 200,
        headers: {
          "Set-Cookie":
            `m4na_session=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`,
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("M4NA session completion error:", error);

    return Response.json(
      { error: "An unexpected authentication error occurred." },
      { status: 500 }
    );
  }
}
