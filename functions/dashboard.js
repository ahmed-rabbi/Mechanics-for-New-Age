export async function onRequest({ request, env }) {
  const LOGIN_URL = "/login";
  const ELIGIBILITY_URL =
    "https://mechanicsfornewage.com/wp-json/m4na/v1/eligibility";

  const clearSessionCookie =
    "m4na_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

  const redirectToLogin = () =>
    new Response(null, {
      status: 302,
      headers: {
        Location: LOGIN_URL,
        "Set-Cookie": clearSessionCookie,
        "Cache-Control": "no-store"
      }
    });

  const errorResponse = (message) =>
    new Response(message, {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=UTF-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });

  // Required Cloudflare configuration
  if (!env.M4NA_SESSIONS || !env.M4NA_WP_VERIFICATION_SECRET) {
    return errorResponse(
      "The M4NA account service is temporarily unavailable."
    );
  }

  // Read the session cookie
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookies = {};

  for (const item of cookieHeader.split(";")) {
    const separator = item.indexOf("=");

    if (separator > -1) {
      const name = item.slice(0, separator).trim();
      const value = item.slice(separator + 1).trim();
      cookies[name] = value;
    }
  }

  const sessionId = cookies.m4na_session || "";

  if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
    return redirectToLogin();
  }

  // Retrieve the Cloudflare KV session
  let session;

  try {
    const storedSession = await env.M4NA_SESSIONS.get(
      `session:${sessionId}`
    );

    if (!storedSession) {
      return redirectToLogin();
    }

    session = JSON.parse(storedSession);
  } catch (error) {
    console.error("M4NA session retrieval error:", error);
    return errorResponse(
      "Unable to verify your account session. Please try again."
    );
  }

  // Accept only WordPress-authenticated sessions
  if (
    session.auth_provider !== "wordpress" ||
    !session.user ||
    !session.user.email
  ) {
    return redirectToLogin();
  }

  const email = String(session.user.email).trim().toLowerCase();

  // Verify current membership directly with WordPress
  let eligibilityResponse;

  try {
    eligibilityResponse = await fetch(ELIGIBILITY_URL, {
      method: "POST",
      headers: {
        "Authorization":
          `Bearer ${env.M4NA_WP_VERIFICATION_SECRET}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ email })
    });
  } catch (error) {
    console.error("WordPress eligibility connection error:", error);

    // Keep the existing session if the verification service is unavailable.
    return errorResponse(
      "Unable to verify your member account. Please try again later."
    );
  }

  if (!eligibilityResponse.ok) {
  const status = eligibilityResponse.status;

  console.error(
    "WordPress eligibility service returned:",
    status
  );

  return errorResponse(
    `WordPress verification failed. HTTP status: ${status}`
  );
}

  let eligibility;

  try {
    eligibility = await eligibilityResponse.json();
  } catch (error) {
    console.error("Invalid WordPress eligibility response:", error);

    return errorResponse(
      "The account verification service returned an invalid response."
    );
  }

  // An ineligible account must lose its reader session.
  if (
    eligibility.eligible !== true ||
    !eligibility.user ||
    !eligibility.user.email
  ) {
    try {
      await env.M4NA_SESSIONS.delete(`session:${sessionId}`);
    } catch (error) {
      console.error("Unable to delete ineligible session:", error);
    }

    return redirectToLogin();
  }

  // Use the freshly verified WordPress identity.
  const displayName = String(
    eligibility.user.name || "M4NA Member"
  );

  const memberEmail = String(
    eligibility.user.email
  );

  // Escape values before inserting them into HTML.
  const escapeHTML = (value) =>
    String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);

  const safeName = escapeHTML(displayName);
  const safeEmail = escapeHTML(memberEmail);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex,nofollow">
<title>M4NA Member Dashboard</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #f7f8f2;
  color: #283321;
  font-family: Arial, Helvetica, sans-serif;
}

header {
  background: #26321b;
  color: #fff;
  padding: 25px 20px;
  text-align: center;
}

header h1 {
  margin: 0;
  font-size: 27px;
  letter-spacing: 1px;
}

header p {
  margin: 9px 0 0;
  color: #dce8c9;
  font-size: 14px;
}

.container {
  width: min(1100px, 92%);
  margin: 32px auto;
}

.welcome {
  margin-bottom: 25px;
}

.welcome h2 {
  color: #354723;
  margin-bottom: 8px;
}

.welcome p {
  color: #65705c;
  line-height: 1.6;
}

.card {
  background: #fff;
  border: 1px solid #e1e7d8;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 22px;
  box-shadow: 0 3px 12px rgba(38,50,27,0.05);
}

.card h3 {
  color: #40572b;
  margin-top: 0;
  margin-bottom: 17px;
}

.profile-row {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0e8;
  flex-wrap: wrap;
}

.profile-row:last-child {
  border-bottom: none;
}

.profile-label {
  color: #737c6b;
  font-size: 14px;
}

.profile-value {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.status {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 20px;
  background: #e8f3df;
  color: #365c25;
  font-size: 13px;
  font-weight: 700;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.resource-card {
  background: #fff;
  border: 1px solid #e1e7d8;
  border-radius: 12px;
  padding: 23px;
  box-shadow: 0 3px 12px rgba(38,50,27,0.04);
}

.resource-card h3 {
  color: #40572b;
  margin-top: 0;
}

.resource-card p {
  color: #687260;
  line-height: 1.6;
  font-size: 14px;
}

.button {
  display: inline-block;
  background: #52652f;
  color: #fff;
  text-decoration: none;
  padding: 11px 18px;
  border-radius: 7px;
  margin-top: 8px;
  font-size: 14px;
  font-weight: 600;
}

.button:hover {
  background: #3d5025;
}

.security-note {
  color: #687260;
  line-height: 1.7;
  font-size: 14px;
}

.logout {
  display: inline-block;
  background: #7a392e;
  color: white;
  text-decoration: none;
  padding: 12px 22px;
  border-radius: 7px;
  font-weight: 600;
}

.logout:hover {
  background: #602a22;
}

footer {
  background: #26321b;
  color: #e3ebd9;
  text-align: center;
  padding: 23px 15px;
  margin-top: 45px;
  font-size: 13px;
  line-height: 1.7;
}

footer a {
  color: #c9dda7;
  text-decoration: none;
}

@media (max-width: 650px) {
  header h1 {
    font-size: 22px;
  }

  .grid {
    grid-template-columns: 1fr;
  }

  .card,
  .resource-card {
    padding: 19px;
  }

  .profile-row {
    display: block;
  }

  .profile-value {
    display: block;
    margin-top: 7px;
  }
}
</style>
</head>

<body>

<header>
  <h1>MECHANICS FOR NEW AGE</h1>
  <p>M4NA Member Dashboard</p>
</header>

<main class="container">

  <section class="welcome">
    <h2>Welcome, ${safeName}</h2>
    <p>
      Your M4NA member session has been verified.
      You can access the available member research resources below.
    </p>
  </section>

  <section class="card">
    <h3>My Profile</h3>

    <div class="profile-row">
      <span class="profile-label">Display Name</span>
      <span class="profile-value">${safeName}</span>
    </div>

    <div class="profile-row">
      <span class="profile-label">Registered Email</span>
      <span class="profile-value">${safeEmail}</span>
    </div>

    <div class="profile-row">
      <span class="profile-label">Account Status</span>
      <span class="status">Verified Member</span>
    </div>

    <div class="profile-row">
      <span class="profile-label">Session Status</span>
      <span class="status">Active</span>
    </div>
  </section>

  <section class="grid">

    <article class="resource-card">
      <h3>My Research</h3>
      <p>
        Explore the M4NA research platform and its scientific
        publications and research activities.
      </p>
      <a class="button"
         href="https://mechanicsfornewage.com/">
        Research Homepage
      </a>
    </article>

    <article class="resource-card">
      <h3>Research Laboratories</h3>
      <p>
        Visit the M4NA Laboratory and explore its available
        research panels and scientific resources.
      </p>
      <a class="button"
         href="https://mechanicsfornewage.com/laboratory/">
        Visit Laboratory
      </a>
    </article>

    <article class="resource-card">
      <h3>Member Resources</h3>
      <p>
        Access the M4NA Classical Mechanics digital reader.
        Reading access is available to eligible members.
      </p>
      <a class="button" href="/library">
        Open Digital Library
      </a>
    </article>

    <article class="resource-card">
      <h3>Account Security</h3>
      <p class="security-note">
        Your membership and email verification are checked
        through your M4NA WordPress account.
        Additional M4NA-branded password and profile
        management features are being integrated.
      </p>
    </article>

  </section>

  <section class="card" style="text-align:center;">
    <h3>Account Session</h3>
    <p class="security-note">
      Sign out when you have finished using your member account.
    </p>
    <a class="logout" href="/auth/logout">
      Sign Out
    </a>
  </section>

</main>

<footer>
  <strong>MECHANICS FOR NEW AGE (M4NA)</strong><br>
  Redefining the Foundations of Mechanics &amp; Cosmology<br>
  <a href="https://mechanicsfornewage.com/">
    www.mechanicsfornewage.com
  </a>
</footer>

</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "Pragma": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin"
    }
  });
}
