export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>M4NA Central Login</title>

<style>
* { box-sizing: border-box; }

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
  background: #ffffff;
  padding: 38px;
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(38, 50, 27, 0.08);
}

.logo {
  text-align: center;
  font-size: 27px;
  font-weight: 700;
  color: #26321b;
  margin-bottom: 8px;
}

.subtitle {
  text-align: center;
  color: #68745d;
  font-size: 14px;
  margin-bottom: 30px;
}

h2 {
  text-align: center;
  font-size: 21px;
  margin-bottom: 15px;
}

.description {
  text-align: center;
  color: #68745d;
  font-size: 14px;
  line-height: 1.7;
  margin-bottom: 27px;
}

#loginButton {
  width: 100%;
  margin-top: 10px;
  padding: 15px;
  border: none;
  border-radius: 8px;
  background: #526b32;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

#loginButton:hover { background: #405526; }

#loginButton:disabled {
  opacity: 0.6;
  cursor: wait;
}

.message {
  display: none;
  margin-top: 17px;
  padding: 12px;
  border-radius: 7px;
  font-size: 14px;
  line-height: 1.5;
}

.error {
  display: block;
  background: #fff0ef;
  color: #a32c24;
}

.links {
  text-align: center;
  margin-top: 24px;
  font-size: 14px;
  line-height: 2;
}

.links a {
  color: #526b32;
  text-decoration: none;
  font-weight: 600;
}

.security-note {
  text-align: center;
  color: #68745d;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 20px;
}

@media (max-width: 480px) {
  .login-box { padding: 28px 22px; }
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
    Access your M4NA account securely using your
    registered and email-verified membership.
  </div>

  <button type="button" id="loginButton">
    Continue with M4NA Account
  </button>

  <div id="message" class="message"></div>

  <div class="security-note">
    Secure authentication through the official
    M4NA membership system.
  </div>

  <div class="links">

    <div>
      Forgot your password?
      <a href="/forgot-password">Reset Password</a>
    </div>

    <div>
      New to M4NA?
      <a href="/register-page">Create an account</a>
    </div>

    <div>
      <a href="/">Return to M4NA</a>
    </div>

  </div>

</div>

<script>
const button = document.getElementById("loginButton");
const message = document.getElementById("message");

button.addEventListener("click", function() {

  message.className = "message";
  message.textContent = "";

  button.disabled = true;
  button.textContent = "Connecting securely...";

  const params = new URLSearchParams(window.location.search);

  let returnTo = params.get("return_to") || "/dashboard";

  if (
    !returnTo.startsWith("/") ||
    returnTo.startsWith("//") ||
    returnTo.includes("\\\\") ||
    /[\\r\\n]/.test(returnTo)
  ) {
    returnTo = "/dashboard";
  }

  window.location.href =
    "/auth/login?return_to=" + encodeURIComponent(returnTo);

});
</script>

</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
