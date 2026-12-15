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
* {
  box-sizing: border-box;
}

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
  max-width: 480px;
  background: #fff;
  padding: 30px;
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(38,50,27,.08);
}

.brand {
  text-align: center;
  font-size: 13px;
  letter-spacing: 2px;
  color: #71834b;
  font-weight: bold;
}

h1 {
  text-align: center;
  font-size: 25px;
  margin: 14px 0;
}

h2 {
  font-size: 18px;
  margin-top: 24px;
}

p {
  text-align: center;
  color: #66705d;
  line-height: 1.6;
}

.section {
  background: #f8faf4;
  border: 1px solid #e1e8d7;
  border-radius: 10px;
  padding: 17px;
  margin-top: 18px;
}

label {
  display: block;
  margin: 15px 0 7px;
  font-weight: bold;
  font-size: 14px;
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
  font-size: 19px;
}

.action {
  width: 100%;
  margin-top: 15px;
  padding: 14px;
  border: 0;
  border-radius: 7px;
  background: #b2cb70;
  color: #26321b;
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
}

.action:disabled {
  opacity: .6;
  cursor: wait;
}

#passwordPanel {
  display: none;
}

#message {
  margin-top: 18px;
  font-size: 14px;
  text-align: center;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.note {
  background: #f5f7f0;
  padding: 12px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.5;
}

.back {
  display: block;
  text-align: center;
  margin-top: 22px;
  color: #536b32;
}

@media (max-width: 480px) {
  .card {
    padding: 22px;
  }
}
</style>
</head>

<body>

<div class="card">

  <div class="brand">MECHANICS FOR NEW AGE</div>

  <h1>Reset Your Password</h1>

  <p>
    Recover your M4NA account using either an email
    link or a verification code.
  </p>

  <div class="section" id="codePanel">

    <h2>Option 1: Verification Code</h2>

    <p>
      Enter your registered email address to request
      a recovery email.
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

      <button
        id="sendButton"
        class="action"
        type="submit"
      >
        Send Recovery Email
      </button>

    </form>

    <label for="otp">Verification Code</label>

    <input
      id="otp"
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      maxlength="8"
      placeholder="Enter your email code"
    >

    <button
      id="verifyButton"
      class="action"
      type="button"
    >
      Verify Code
    </button>

    <p style="font-size:12px;">
      Enter the code received in your latest recovery email.
    </p>

  </div>

  <div class="section">

    <h2>Option 2: Email Recovery Link</h2>

    <p>
      Request a recovery email above, then click
      <strong>Reset My Password</strong> in that email.
      Your recovery link will be verified automatically.
    </p>

  </div>

  <div class="section" id="passwordPanel">

    <h2>Choose Your New Password</h2>

    <div class="note">
      Minimum 8 characters, including uppercase,
      lowercase and a number.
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
        >👁</button>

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
        >👁</button>

      </div>

      <button
        id="submitButton"
        class="action"
        type="submit"
      >
        Update Password
      </button>

    </form>

  </div>

  <div id="message" role="status">
    You can request a recovery email or use your email recovery link.
  </div>

  <a class="back" href="/login">Return to Sign In</a>

</div>

<script>

const supabaseUrl = ${supabaseUrl};
const supabaseKey = ${supabaseKey};

const codeForm = document.getElementById("codeForm");
const resetForm = document.getElementById("resetForm");

const emailInput = document.getElementById("email");
const otpInput = document.getElementById("otp");

const sendButton = document.getElementById("sendButton");
const verifyButton = document.getElementById("verifyButton");
const submitButton = document.getElementById("submitButton");

const passwordPanel = document.getElementById("passwordPanel");
const message = document.getElementById("message");

let recoveryToken = null;

function showMessage(text) {
  message.textContent = text;
}

function showPasswordPanel() {
  passwordPanel.style.display = "block";
  passwordPanel.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function cleanAddress() {
  history.replaceState(null, "", window.location.pathname);
}

// Password visibility

document.querySelectorAll(".toggle-password").forEach(function(toggle) {

  toggle.addEventListener("click", function() {

    const input = document.getElementById(toggle.dataset.target);

    input.type =
      input.type === "password" ? "text" : "password";

  });

});

// EMAIL LINK RECOVERY

async function initializeRecovery() {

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

    showMessage(
      "Your recovery link is invalid or expired. Request a new recovery email or use the verification code."
    );

    return;
  }

  const accessToken = hashParams.get("access_token");
  const tokenType = hashParams.get("type");

  if (accessToken && tokenType === "recovery") {

    recoveryToken = accessToken;

    cleanAddress();

    showPasswordPanel();

    showMessage(
      "Your email recovery link has been verified. You can now create a new password."
    );

    return;
  }

  showMessage(
    "Choose either recovery method above. Your verification code field is available whenever you need it."
  );

}

// REQUEST RECOVERY EMAIL

codeForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const email = emailInput.value.trim();

  if (!email) {
    showMessage("Please enter your registered email.");
    return;
  }

  sendButton.disabled = true;

  showMessage("Requesting your recovery email...");

  try {

    const response = await fetch(
      "/auth/forgot-password",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {

      throw new Error(
        result.error ||
        "Unable to request the recovery email."
      );

    }

    showMessage(
      "If an account exists for this email, a recovery email has been requested. Check your inbox for the recovery link or verification code."
    );

  } catch (error) {

    showMessage(error.message);

  } finally {

    sendButton.disabled = false;

  }

});

// VERIFY RECOVERY CODE

verifyButton.addEventListener("click", async function() {

  const email = emailInput.value.trim();
  const otp = otpInput.value.trim();

  if (!email) {

    showMessage("Please enter your registered email first.");

    return;
  }

  if (!/^\\d{6,8}$/.test(otp)) {

    showMessage(
      "Please enter the complete verification code from your recovery email."
    );

    return;
  }

  verifyButton.disabled = true;

  showMessage("Verifying your recovery code...");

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
        result.error_description ||
        "Verification failed. Check your newest recovery email and try again."
      );

    }

    recoveryToken = result.access_token;

    showPasswordPanel();

    showMessage(
      "Your email verification code has been accepted. You can now create a new password."
    );

  } catch (error) {

    showMessage(error.message);

  } finally {

    verifyButton.disabled = false;

  }

});

// UPDATE PASSWORD

resetForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const password =
    document.getElementById("password").value;

  const confirmation =
    document.getElementById("confirmPassword").value;

  if (!recoveryToken) {

    showMessage(
      "Please verify your recovery link or verification code first."
    );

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

      window.location.href =
        "/login?password_reset=success";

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
