export async function onRequest(context) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>M4NA Member Registration</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  padding: 20px 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f6f8f1;
  font-family: Arial, sans-serif;
  color: #26321b;
}

.container {
  width: 100%;
  max-width: 420px;
  background: #ffffff;
  padding: 28px 30px;
  border: 1px solid #e4ead8;
  border-radius: 13px;
  box-shadow: 0 10px 30px rgba(38,50,27,.07);
}

.brand {
  text-align: center;
  color: #78963d;
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 1.5px;
}

h1 {
  text-align: center;
  font-size: 25px;
  margin: 12px 0 7px;
}

.subtitle {
  text-align: center;
  color: #697260;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 20px;
}

label {
  display: block;
  font-size: 13px;
  font-weight: bold;
  margin: 13px 0 6px;
}

input {
  width: 100%;
  padding: 12px;
  border: 1px solid #dce3d2;
  border-radius: 7px;
  font-size: 14px;
  outline: none;
}

input:focus {
  border-color: #91ad58;
  box-shadow: 0 0 0 3px rgba(178,203,112,.18);
}

.password-wrap {
  position: relative;
}

.password-wrap input {
  padding-right: 45px;
}

.toggle-password {
  position: absolute;
  right: 9px;
  top: 50%;
  transform: translateY(-50%);
  width: 30px;
  height: 30px;
  margin: 0;
  padding: 5px;
  background: transparent;
  border: none;
  color: #718052;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toggle-password:hover {
  background: transparent;
  color: #526b35;
}

.toggle-password svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

button {
  width: 100%;
  padding: 13px;
  margin-top: 19px;
  border: none;
  border-radius: 7px;
  background: #78963d;
  color: white;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
}

button:hover {
  background: #627d31;
}

button:disabled {
  opacity: .6;
  cursor: wait;
}

.message {
  display: none;
  margin-top: 14px;
  padding: 11px;
  border-radius: 7px;
  font-size: 12px;
  line-height: 1.5;
}

.success {
  display: block;
  background: #eef6e5;
  color: #38551e;
}

.error {
  display: block;
  background: #fff0ed;
  color: #a23c2d;
}

.divider {
  height: 1px;
  background: #e8ecdf;
  margin: 22px 0;
}

.login {
  text-align: center;
  font-size: 12px;
  color: #697260;
  margin-top: 19px;
}

.login a {
  color: #6e8b37;
  font-weight: bold;
  text-decoration: none;
}

#codeSection {
  display: none;
}

.note {
  font-size: 11px;
  color: #77806c;
  line-height: 1.5;
  margin-top: 10px;
}

@media (max-width: 480px) {
  .container {
    padding: 23px 20px;
  }

  h1 {
    font-size: 23px;
  }
}
</style>
</head>

<body>

<main class="container">

  <div class="brand">MECHANICS FOR NEW AGE</div>

  <h1>Join M4NA</h1>

  <p class="subtitle">
    Create your M4NA member account and become part
    of our scientific research community.
  </p>

  <form id="registerForm">

    <label for="email">Email Address *</label>
    <input
      id="email"
      type="email"
      placeholder="Enter your email address"
      autocomplete="email"
      maxlength="254"
      required
    >

    <label for="password">Password *</label>

    <div class="password-wrap">
      <input
        id="password"
        type="password"
        minlength="8"
        placeholder="At least 8 characters"
        autocomplete="new-password"
        required
      >

      <button
        class="toggle-password"
        type="button"
        data-target="password"
        aria-label="Show password"
        title="Show password"
      >
        <svg viewBox="0 0 24 24">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      </button>
    </div>

    <label for="confirmPassword">Confirm Password *</label>

    <div class="password-wrap">
      <input
        id="confirmPassword"
        type="password"
        minlength="8"
        placeholder="Enter your password again"
        autocomplete="new-password"
        required
      >

      <button
        class="toggle-password"
        type="button"
        data-target="confirmPassword"
        aria-label="Show password"
        title="Show password"
      >
        <svg viewBox="0 0 24 24">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      </button>
    </div>

    <button id="registerButton" type="submit">
      Create My Account
    </button>

  </form>

  <div id="registerMessage" class="message"></div>

  <section id="codeSection">

    <div class="divider"></div>

    <h2 style="text-align:center;font-size:19px;">
      Verify Your Email
    </h2>

    <p class="subtitle">
      Enter the eight-digit verification code sent to your email address.
    </p>

    <form id="codeForm">

      <label for="verificationCode">Verification Code *</label>

      <input
        id="verificationCode"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        placeholder="Enter your eight-digit code"
        maxlength="8"
        pattern="[0-9]{8}"
        required
      >

      <button id="verifyButton" type="submit">
        Verify Email & Continue
      </button>

    </form>

    <div id="codeMessage" class="message"></div>

    <p class="note">
      You can also verify your email by clicking the
      confirmation link sent to your inbox.
    </p>

  </section>

  <div class="login">
    Already a member?
    <a href="/login">Sign in</a>
  </div>

</main>

<script>
const registerForm = document.getElementById("registerForm");
const codeForm = document.getElementById("codeForm");

const registerMessage = document.getElementById("registerMessage");
const codeMessage = document.getElementById("codeMessage");
const codeSection = document.getElementById("codeSection");

let registeredEmail = "";

// Show or hide passwords
document.querySelectorAll(".toggle-password").forEach(function(button) {
  button.addEventListener("click", function() {
    const input = document.getElementById(
      button.dataset.target
    );

    const showing = input.type === "text";

    input.type = showing ? "password" : "text";

    button.setAttribute(
      "aria-label",
      showing ? "Show password" : "Hide password"
    );

    button.setAttribute(
      "title",
      showing ? "Show password" : "Hide password"
    );
  });
});

function showMessage(element, message, type) {
  element.textContent = message;
  element.className = "message " + type;
}

// Registration
registerForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const email = document.getElementById("email")
    .value.trim().toLowerCase();

  const password = document.getElementById("password").value;

  const confirmPassword =
    document.getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    showMessage(
      registerMessage,
      "The passwords do not match.",
      "error"
    );
    return;
  }

  if (password.length < 8) {
    showMessage(
      registerMessage,
      "Your password must contain at least 8 characters.",
      "error"
    );
    return;
  }

  const button = document.getElementById("registerButton");

  button.disabled = true;
  button.textContent = "Creating Account...";

  try {
    const response = await fetch("/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        display_name: email,
        email: email,
        password: password
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Registration could not be completed."
      );
    }

    registeredEmail = email;

    showMessage(
      registerMessage,
      result.message || "Your account has been created. Please verify your email.",
      "success"
    );

    codeSection.style.display = "block";

    document.getElementById("email").readOnly = true;

    document.getElementById("verificationCode").focus();

  } catch (error) {
    showMessage(
      registerMessage,
      error.message,
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "Create My Account";
  }
});

// Eight-digit email verification
codeForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const token = document.getElementById("verificationCode")
    .value.trim();

  if (!/^[0-9]{8}$/.test(token)) {
    showMessage(
      codeMessage,
      "Please enter a valid eight-digit verification code.",
      "error"
    );
    return;
  }

  const button = document.getElementById("verifyButton");

  button.disabled = true;
  button.textContent = "Verifying...";

  try {
    const response = await fetch("/auth/verify-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: registeredEmail,
        token: token
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Email verification failed."
      );
    }

    if (!result.access_token) {
      throw new Error(
        "Email verified, but the authentication token was not received."
      );
    }

    const completion = await fetch("/auth/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        access_token: result.access_token
      })
    });

    const completionResult = await completion.json();

    if (!completion.ok || !completionResult.success) {
      throw new Error(
        completionResult.error ||
        "Your account could not be activated."
      );
    }

    showMessage(
      codeMessage,
      "Your email is verified. Welcome to M4NA!",
      "success"
    );

    button.textContent = "Verified Successfully";

    setTimeout(function() {
      window.location.href = "/dashboard";
    }, 1500);

  } catch (error) {
    showMessage(
      codeMessage,
      error.message,
      "error"
    );

    button.disabled = false;
    button.textContent = "Verify Email & Continue";
  }
});
</script>

</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}
