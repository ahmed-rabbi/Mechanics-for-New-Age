```javascript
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
    !env.SUPABASE_SERVICE_ROLE_KEY ||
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

    // 1. Validate the Supabase access token.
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
        { error: "Your verified account details are incomplete." },
        { status: 400 }
      );
    }

    const serviceHeaders = {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "Authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
    };

    // 2. Find the existing M4NA profile.
    const profileUrl =
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,display_name,email,status`;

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
    let profile = profiles[0];

    // 3. Automatically create a missing profile,
    // but only after Supabase confirms email verification.
    if (!profile) {
      const metadataName =
        authUser.user_metadata &&
        typeof authUser.user_metadata.display_name === "string"
          ? authUser.user_metadata.display_name.trim()
          : "";

      const displayName = metadataName || email;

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
          "M4NA automatic profile creation failed:",
          await createResponse.text()
        );

        return Response.json(
          {
            error: "Your email is verified, but your member profile could not be created. Please try again."
          },
          { status: 500 }
        );
      }

      // Retrieve the profile, including if another request
      // created it at the same time.
      profileResponse = await fetch(profileUrl, {
        headers: serviceHeaders
      });

      if (!profileResponse.ok) {
        console.error(
          "M4NA profile confirmation failed:",
          await profileResponse.text()
        );

        return Response.json(
          { error: "Your member profile could not be confirmed." },
          { status: 500 }
        );
      }

      profiles = await profileResponse.json();
      profile = profiles[0];
    }

    if (!profile) {
      return Response.json(
        { error: "Your M4NA member profile could not be confirmed." },
        { status: 500 }
      );
    }

    // 4. Preserve account moderation.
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
        { error: "Your M4NA display name is missing. Please contact the administrator." },
        { status: 403 }
      );
    }

    // 5. Generate a secure random session identifier.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const sessionUser = {
      id: userId,
      name: displayName,
      email: profile.email || email
    };

    // 6. Preserve the existing seven-day session.
    await env.M4NA_SESSIONS.put(
      `session:${sessionId}`,
      JSON.stringify({
        user: sessionUser,
        createdAt: new Date().toISOString()
      }),
      { expirationTtl: 604800 }
    );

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
    console.error("M
