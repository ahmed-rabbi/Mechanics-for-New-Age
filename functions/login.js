export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  const returnTo = url.searchParams.get("return_to") || "/";

  const safeReturn =
    returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M4NA Account Login</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #f5f7f0;
  font-family: Arial, sans-serif;
  color: #26321b;
}

.login-box {
  width: 100%;
  max-width: 430px;
  padding: 40px 34px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(38,50,27,.09);
  text-align: center;
}

.logo {
  font-size: 30px;
  font-weight: 700;
  margin-bottom: 7px;
}

.subtitle {
  color: #68745d;
  font-size: 14px;
  margin-bottom: 32px;
}

h2 {
  font-size: 22px;
  margin-bottom: 14px;
}

.description {
  color: #68745d;
  font-size: 14px;
  line-height: 1.7;
  margin-bottom: 27px;
}

button {
  width: 100%;
  padding: 15px;
  border: 0;
  border-radius: 8px;
  background: #526b32;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  background: #405526;
}

.links {
  margin-top: 25px;
  font-size: 14px;
  line-height: 2.2;
}

a {
  color: #526b32;
  text-decoration: none;
  font-weight: 600;
}

.security-note {
  margin-top: 24px;
  padding-top: 17px;
  border-top: 1px solid #e8ecdf;
  color: #7a8371;
  font-size: 12px;
  line-height: 1.6;
}
</style>
</head>

<body>

<div class="login-box">

  <div class="logo">M4NA</div>

  <div class="subtitle">
    Mechanics for New Age
  </div>

  <h2>Sign in to your account</h2>

  <div class="description">
    Continue securely using your existing
    M4NA WordPress account.
    <br><br>
    No new account or password change is required.
  </div>

  <button id="loginButton" type="button">
    Continue with M4NA Account
  </button>

  <div class="links">
    <div>
      New to M4NA?
      <a href="https://mechanicsfornewage.com/sign-up/">
        Create an account
      </a>
    </div>

    <div>
      <a href="/">Return to M4NA</a>
    </div>
  </div>

  <div class="security-note">
    Your membership is verified through
    the official M4NA account system.
  </div>

</div>

<script>
const returnTo = ${JSON.stringify(safeReturn)};

document.getElementById("loginButton").addEventListener(
  "click",
  function() {
    this.disabled = true;
    this.textContent = "Connecting securely...";

    window.location.href =
      "/auth/login?return_to=" + encodeURIComponent(returnTo);
  }
);
</script>

</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}
