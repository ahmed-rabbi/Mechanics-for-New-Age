export async function onRequest({ request, env }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed." },
      { status: 405, headers: noCache }
    );
  }

  const secretKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !secretKey ||
    !env.M4NA_SESSIONS
  ) {
    return Response.json(
      { error: "M4NA authentication is not configured." },
      { status: 503, headers: noCache }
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
        { status: 400, headers: noCache }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // 1. Validate the Supabase access token.
    const authResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return Response.json(
        { error: "Email verification could not be confirmed." },
        { status: 401, headers: noCache }
      );
    }

    const authUser = await authResponse.json();

    // 2. Require confirmed email.
    if (!authUser.email_confirmed_at) {
      return Response.json(
        { error: "Please verify your email address first." },
        { status: 403, headers: noCache }
      );
    }

    const userId = authUser.id;
    const email = String(authUser.email || "")
      .trim()
      .toLowerCase();

    if (!userId || !email) {
      return Response.json(
        { error: "Your verified account information is incomplete." },
        { status: 400, headers: noCache }
      );
    }

    // 3. Prepare secure database headers.
    const adminHeaders = {
      apikey: secretKey,
      Accept: "application/json"
    };

    if (!env.SUPABASE_SECRET_KEY) {
      adminHeaders.Authorization = `Bearer ${secretKey}`;
    }

    // 4. Find profile using the verified Supabase user ID.
    const profileUrl =
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,display_name,email,status`;

    let profileResponse = await fetch(profileUrl, {
      headers: adminHeaders
    });

    if (!profileResponse.ok) {
      console.error(
        "M4NA profile lookup failed:",
        await profileResponse.text()
      );

      return Response.json(
        { error: "Your member profile could not be checked." },
        { status: 500, headers: noCache }
      );
    }

    let profiles = await profileResponse.json();
    let profile = profiles[0] || null;

    // 5. If no profile exists, check whether this email
    // already belongs to another M4NA member record.
    if (!profile) {
      const emailUrl =
        `${supabaseUrl}/rest/v1/m4na_member_profiles` +
        `?email=eq.${encodeURIComponent(email)}` +
        `&select=user_id,email,status`;

      const emailResponse = await fetch(emailUrl, {
        headers: adminHeaders
      });

      if (!emailResponse.ok) {
        console.error(
          "M4NA email identity lookup failed:",
          await emailResponse.text()
        );

        return Response.json(
          { error: "Your existing member identity could not be checked." },
          { status: 500, headers: noCache }
        );
      }

      const emailProfiles = await emailResponse.json();

      if (emailProfiles.length > 0) {
        // Never create a duplicate identity or take over
        // an existing member profile automatically.
        return Response.json(
          {
            error:
              "A member profile already exists for this email address. Please contact the M4NA administrator to reconcile your account."
          },
          { status: 409, headers: noCache }
        );
      }

      // 6. Create a new profile only after email verification.
      const metadata = authUser.user_metadata || {};

      const displayName =
        typeof metadata.display_name === "string" &&
        metadata.display_name.trim()
          ? metadata.display_name.trim()
          : email;

      const createResponse = await fetch(
        `${supabaseUrl}/rest/v1/m4na_member_profiles`,
        {
          method: "POST",
          headers: {
            ...adminHeaders,
            "Content-Type": "application/json",
            Prefer: "return=representation"
          },
          body: JSON.stringify({
            user_id: userId,
            email,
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

        return Response.json(
          {
            error:
              "Your verified account could not be registered as an M4NA member. Please contact the administrator."
          },
          { status: 500, headers: noCache }
        );
      }

      const createdProfiles = await createResponse.json();
      profile = createdProfiles[0] || null;
    }

    if (!profile) {
      return Response.json(
        { error: "Your M4NA member profile could not be confirmed." },
        { status: 500, headers: noCache }
      );
    }

    // 7. Never reactivate suspended or banned members.
    if (profile.status !== "active") {
      return Response.json(
        {
          error:
            "Your M4NA account is suspended or banned. Please contact the administrator."
        },
        { status: 403, headers: noCache }
      );
    }

    const displayName =
      typeof profile.display_name === "string"
        ? profile.display_name.trim()
        : "";

    if (!displayName) {
      return Response.json(
        { error: "Your M4NA display name is missing." },
        { status: 403, headers: noCache }
      );
    }

    // 8. Generate a cryptographically secure session ID.
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    // 9. Store the M4NA session for seven days.
    await env.M4NA_SESSIONS.put(
      `session:${sessionId}`,
      JSON.stringify({
        user: {
          id: userId,
          name: displayName,
          email: profile.email || email
        },
        createdAt: new Date().toISOString()
      }),
      { expirationTtl: 604800 }
    );

    // 10. Establish the secure M4NA browser session.
    return Response.json(
      {
        success: true,
        message: "M4NA authentication completed."
      },
      {
        status: 200,
        headers: {
          ...noCache,
          "Set-Cookie":
            `m4na_session=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
        }
      }
    );

  } catch (error) {
    console.error(
      "M4NA session completion error:",
      error.message
    );

    return Response.json(
      { error: "An unexpected authentication error occurred." },
      { status: 500, headers: noCache }
    );
  }
}
