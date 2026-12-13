export async function onRequestGet({ env }) {

  const supabaseUrl = JSON.stringify(env.SUPABASE_URL);
  const supabaseKey = JSON.stringify(env.SUPABASE_PUBLISHABLE_KEY);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reset Password | M4NA</title>

<style>
* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: Arial, sans-serif;
  background: #f5f7f0;
  color: #26321b;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.card {
  width: 100%;
  max-width: 440px;
  background: #fff;
  padding: 32px;
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(38,50,27,.08);
}

.brand {
  text-align: center;
  font-size: 14px;
  letter-spacing: 2px;
  color: #71834b;
  font-weight: bold;
}

h1 {
  text-align: center;
  font-size: 25px;
  margin: 14px 0;
}

p {
  text-align: center;
  color: #66705d;
  line-height: 1.6;
}

label {
  display: block;
  margin: 18px 0 7px;
  font-weight: bold;
}

input {
  width: 100%;
  padding: 13px;
  border: 1px solid #d8dfce;
  border-radius: 7px;
  font-size: 15px;
}

.password-wrap {
  position: relative;
}

.password-wrap input {
  padding-right: 48px;
}

.toggle-password {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 34px;
  height: 34px;
  padding: 6px;
  border: none;
  background: transparent;
  color: #536b32;
  cursor: pointer;
}

.toggle-password svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

.action {
  width: 100%;
  margin-top: 22px;
  padding: 14px;
  border: 0;
  border-radius: 7px;
  background: #b2cb70;
  color: #26321b;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
}

.action:disabled {
  opacity: .6;
  cursor: wait;
}

.panel {
  display: none;
}

#message {
  margin-top: 18px;
  font-size: 14px;
  text-align: center;
  overflow-wrap: anywhere;
}

.back {
  display: block;
  text-align: center;
  margin-top: 22px;
  color: #536b32;
}

.note {
  background: #f5f7f0;
  padding: 12px;
  border-radius: 8px;
  font-size: 13px;
}
</style>
</head>

<body>

<div class="card">

  <div class="brand">MECHANICS FOR NEW AGE</div>

  <h1>Reset Your Password</h1>

  <p id="intro">
    Verify your recovery request to create a new password.
  </p>

  <div id="codePanel" class="panel">

    <h3>Recover with Email Code</h3>

    <p>
      Enter your registered email address and the verification
      code received in your email.
    </p>

    <form id="codeForm">

      <label for="email">Registered Email</label>

      <input
        id="email"
        type="email"
        autocomplete="email"
        placeholder="Your registered email"
        required
      >

      <label for="otp">Email Verification Code</label>

      <input
        id="otp"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="10"
        placeholder="Enter your email code"
        required
      >

      <button id="verifyButton" class="action" type="submit">
        Verify Code
      </button>

    </form>

  </div>

  <div id="passwordPanel" class="panel">

    <h3>Choose Your New Password</h3>

    <div class="note">
      Minimum 8 characters, including uppercase, lowercase
      and a number.
    </div>

    <form id="resetForm">

      <label for="password">New Password</label>

      <div class="password-wrap">

        <input
          id="password"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
        >

        <button
          class="toggle-password"
          type="button"
          data-target="password"
          aria-label="Show password"
        >
          👁
        </button>

      </div>

      <label for="confirmPassword">Confirm New Password</label>

      <div class="password-wrap">

        <input
          id="confirmPassword"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
        >

        <button
          class="toggle-password"
          type="button"
          data-target="confirmPassword"
          aria-label="Show confirmation password"
        >
          👁
        </button>

      </div>

      <button id="submitButton" class="action" type="submit">
        Update Password
      </button>

    </form>

  </div>

  <div id="message" role="status">
    Checking your recovery request...
  </div>

  <a class="back" href="/login">Return to Sign In</a>

</div>

<script>

const supabaseUrl = ${supabaseUrl};
const supabaseKey = ${supabaseKey};

const codePanel = document.getElementById("codePanel");
const passwordPanel = document.getElementById("passwordPanel");

const codeForm = document.getElementById("codeForm");
const resetForm = document.getElementById("resetForm");

const message = document.getElementById("message");

const verifyButton = document.getElementById("verifyButton");
const submitButton = document.getElementById("submitButton");

let recoveryToken = null;

function showMessage(text) {
  message.textContent = text;
}

function showCodePanel() {
  codePanel.style.display = "block";
  passwordPanel.style.display = "none";
}

function showPasswordPanel() {
  codePanel.style.display = "none";
  passwordPanel.style.display = "block";
}

function cleanAddress() {
  history.replaceState(null, "", window.location.pathname);
}

// Independent password visibility controls

document.querySelectorAll(".toggle-password").forEach(function(toggle) {

  toggle.addEventListener("click", function() {

    const input = document.getElementById(toggle.dataset.target);

    input.type = input.type === "password" ? "text" : "password";

  });

});

// METHOD 1: Verify email recovery link

async function initializeRecovery() {

  try {

    const hashParams = new URLSearchParams(
      window.location.hash.substring(1)
    );

    const queryParams = new URLSearchParams(
      window.location.search
    );

    const recoveryError =
      hashParams.get("error_description") ||
      queryParams.get("error_description");

    if (recoveryError) {
      showCodePanel();
      showMessage(
        "Recovery link invalid or expired. You may use email-code recovery instead."
      );
      return;
    }

    const accessToken = hashParams.get("access_token");
    const tokenType = hashParams.get("type");

    if (accessToken && tokenType === "recovery") {

      recoveryToken = accessToken;

      cleanAddress();

      showPasswordPanel();

      showMessage("Recovery link verified. Enter your new password.");

      return;
    }

    const pkceCode = queryParams.get("code");

    if (pkceCode) {

      const response = await fetch(
        supabaseUrl + "/auth/v1/token?grant_type=pkce",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": supabaseKey
          },
          body: JSON.stringify({
            auth_code: pkceCode
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.access_token) {
        throw new Error("Recovery link is invalid or expired.");
      }

      recoveryToken = result.access_token;

      cleanAddress();

      showPasswordPanel();

      showMessage("Recovery link verified. Enter your new password.");

      return;
    }

    showCodePanel();

    showMessage(
      "Enter your registered email and recovery code."
    );

  } catch (error) {

    showCodePanel();

    showMessage(error.message);

  }

}

// METHOD 2: Verify email recovery code

codeForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const otp = document.getElementById("otp").value.trim();

  if (!/^\\d{6,10}$/.test(otp)) {

    showMessage(
      "Please enter the numeric verification code from your email."
    );

    return;
  }

  verifyButton.disabled = true;

  showMessage("Verifying your email code...");

  try {

    const response = await fetch(
      supabaseUrl + "/auth/v1/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey
        },
        body: JSON.stringify({
          email: email,
          token: otp,
          type: "recovery"
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.access_token) {

      throw new Error(
        result.msg ||
        result.message ||
        "Verification failed. Check your email and code."
      );

    }

    recoveryToken = result.access_token;

    showPasswordPanel();

    showMessage(
      "Email code verified successfully. Enter your new password."
    );

  } catch (error) {

    showMessage(error.message);

  } finally {

    verifyButton.disabled = false;

  }

});

// Update password after either verification method

resetForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const password = document.getElementById("password").value;

  const confirmation =
    document.getElementById("confirmPassword").value;

  if (!recoveryToken) {
    showMessage("Please verify your recovery request first.");
    return;
  }

  if (password.length < 8) {
    showMessage("Password must contain at least 8 characters.");
    return;
  }

  if (!/[A-Z]/.test(password)) {
    showMessage("Password must contain an uppercase letter.");
    return;
  }

  if (!/[a-z]/.test(password)) {
    showMessage("Password must contain a lowercase letter.");
    return;
  }

  if (!/[0-9]/.test(password)) {
    showMessage("Password must contain a number.");
    return;
  }

  if (password !== confirmation) {
    showMessage("The passwords do not match.");
    return;
  }

  submitButton.disabled = true;

  showMessage("Updating your password...");

  try {

    const response = await fetch(
      supabaseUrl + "/auth/v1/user",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey,
          "Authorization": "Bearer " + recoveryToken
        },
        body: JSON.stringify({
          password: password
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {

      throw new Error(
        result.message ||
        result.msg ||
        result.error_description ||
        "Password update failed."
      );

    }

    recoveryToken = null;

    resetForm.style.display = "none";

    showMessage(
      "Password updated successfully. Redirecting to Sign In..."
    );

    setTimeout(function() {

      window.location.href = "/login?password_reset=success";

    }, 1800);

  } catch (error) {

    showMessage(error.message);

    submitButton.disabled = false;

  }

});

initializeRecovery();

</script>

</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html;charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });

}
