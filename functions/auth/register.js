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

  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !supabaseKey
  ) {
    return Response.json(
      { error: "Registration is not configured." },
      { status: 503, headers: noCache }
    );
  }

  try {
    const body = await request.json();

    const displayName =
      typeof body.display_name === "string"
        ? body.display_name.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!displayName || !email || !password) {
      return Response.json(
        {
          error: "Display name, email and password are required."
        },
        { status: 400, headers: noCache }
      );
    }

    if (displayName.length > 100) {
      return Response.json(
        { error: "Display name must not exceed 100 characters." },
        { status: 400, headers: noCache }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400, headers: noCache }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400, headers: noCache }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const verificationUrl =
      "https://m4na-research.pages.dev/auth/verify";

    // -----------------------------------------
    // SUPABASE ADMIN DATABASE HEADERS
    // -----------------------------------------

    const adminHeaders = {
      "apikey": supabaseKey,
      "Accept": "application/json"
    };

    // Legacy JWT keys require Bearer authorization.
    // New Supabase secret keys must not be used as Bearer JWTs.
    if (!env.SUPABASE_SECRET_KEY) {
      adminHeaders["Authorization"] =
        "Bearer " + supabaseKey;
    }

    // -----------------------------------------
    // 1. CREATE CENTRAL SUPABASE ACCOUNT
    // -----------------------------------------

    const signupUrl =
  supabaseUrl +
  "/auth/v1/signup?redirect_to=" +
  encodeURIComponent(verificationUrl);

const signupResponse = await fetch(
  signupUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": env.SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({
          email,
          password,
          data: {
            display_name: displayName
          }
        })
      }
    );

    const signupData = await signupResponse.json();

    if (!signupResponse.ok) {
      return Response.json(
        {
          error:
            signupData.msg ||
            signupData.message ||
            signupData.error_description ||
            "Registration could not be completed. Please check your details."
        },
        {
          status: signupResponse.status,
          headers: noCache
        }
      );
    }

    const userId = signupData.user?.id;

    // Supabase may not return a user ID when email
    // confirmation is required or the account already exists.
    if (!userId) {
      return Response.json(
        {
          success: true,
          message:
            "Registration submitted. Please check your email for verification."
        },
        {
          status: 200,
          headers: noCache
        }
      );
    }

    // -----------------------------------------
    // 2. CHECK EXISTING CENTRAL MEMBER PROFILE
    // -----------------------------------------

    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,status`,
      {
        headers: adminHeaders
      }
    );

    if (!existingResponse.ok) {
      console.error(
        "M4NA existing profile check failed:",
        await existingResponse.text()
      );

      return Response.json(
        { error: "Unable to verify your member profile." },
        { status: 500, headers: noCache }
      );
    }

    const existingProfiles = await existingResponse.json();

    if (existingProfiles.length > 0) {
      const existingProfile = existingProfiles[0];

      // Never reactivate suspended or banned members.
      if (existingProfile.status !== "active") {
        return Response.json(
          {
            error:
              "This M4NA account is not currently permitted to register or sign in."
          },
          { status: 403, headers: noCache }
        );
      }

      return Response.json(
        {
          success: true,
          message:
            "Registration submitted. Please check your email for verification."
        },
        { status: 200, headers: noCache }
      );
    }

    // -----------------------------------------
    // 3. CREATE CENTRAL MEMBER PROFILE
    // -----------------------------------------

    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles`,
      {
        method: "POST",
        headers: {
          ...adminHeaders,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({
          user_id: userId,
          display_name: displayName,
          email: email,
          status: "active"
        })
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "M4NA profile creation failed:",
        await profileResponse.text()
      );

      return Response.json(
        {
          error:
            "Your account was created, but profile setup needs administrator attention."
        },
        { status: 500, headers: noCache }
      );
    }

    // -----------------------------------------
    // 4. REGISTRATION SUCCESS
    // -----------------------------------------

    return Response.json(
      {
        success: true,
        message:
          "Registration successful. Please check your email and verify your address before signing in."
      },
      { status: 201, headers: noCache }
    );

  } catch (error) {
    console.error(
      "M4NA registration error:",
      error.message
    );

    return Response.json(
      { error: "An unexpected registration error occurred." },
      { status: 500, headers: noCache }
    );
  }
}
