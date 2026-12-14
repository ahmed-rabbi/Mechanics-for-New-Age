export async function onRequest({ request, env }) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed." },
      { status: 405 }
    );
  }

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY
  ) {
    return Response.json(
      { error: "Registration is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!email || !password) {
      return Response.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    const supabaseUrl =
      env.SUPABASE_URL.replace(/\/+$/, "");

    const signupResponse = await fetch(
      `${supabaseUrl}/auth/v1/signup`,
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
            display_name: email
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
        { status: signupResponse.status }
      );
    }

    return Response.json(
      {
        success: true,
        message:
          "Registration submitted. Please check your email for the eight-digit verification code."
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("M4NA registration error:", error);

    return Response.json(
      { error: "An unexpected registration error occurred." },
      { status: 500 }
    );
  }
}
