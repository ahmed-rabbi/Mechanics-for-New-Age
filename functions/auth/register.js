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

  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    return Response.json(
      { error: "Registration service is unavailable." },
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
        { error: "Display name, email and password are required." },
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

    // Only permit known M4NA website origins.
    const requestUrl = new URL(request.url);

    const allowedHosts = [
      "classical-book-363-preview.m4na-research.pages.dev",
      "m4na-research.pages.dev",
      "mechanicsfornewage.com",
      "www.mechanicsfornewage.com"
    ];

    if (!allowedHosts.includes(requestUrl.hostname)) {
      return Response.json(
        { error: "Registration origin is not permitted." },
        { status: 403, headers: noCache }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    const verificationUrl =
      requestUrl.origin + "/auth/verify";

    // Create the Supabase account.
    // Email confirmation remains mandatory.
    const signupResponse = await fetch(
      supabaseUrl +
      "/auth/v1/signup?redirect_to=" +
      encodeURIComponent(verificationUrl),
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
      console.error(
        "M4NA Supabase registration error:",
        signupData.code || signupData.error_code || "Unknown error"
      );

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

    // IMPORTANT:
    // Do not create an active member profile here.
    // Do not create a member session here.
    // Both happen only after successful email verification.

    return Response.json(
      {
        success: true,
        message:
          "Your registration has been submitted. Please check your email and verify your address before signing in."
      },
      {
        status: 200,
        headers: noCache
      }
    );

  } catch (error) {
    console.error(
      "M4NA registration error:",
      error.message
    );

    return Response.json(
      {
        error:
          "An unexpected registration error occurred. Please try again."
      },
      {
        status: 500,
        headers: noCache
      }
    );
  }
}
