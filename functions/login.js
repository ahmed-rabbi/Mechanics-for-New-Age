```javascript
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
  margin-bottom: 25px;
}

label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  margin: 17px 0 7px;
}

input {
  width: 100%;
  padding: 13px;
  border: 1px solid #d9dfd0;
  border-radius: 8px;
  font-size: 15px;
  outline: none;
}

input:focus {
  border-color: #8ca64e;
  box-shadow: 0 0 0 3px rgba(178, 203, 112, 0.2);
}

/* Password visibility control */
.password-wrap {
  position: relative;
  width: 100%;
}

.password-wrap input {
  padding-right: 48px;
}

.toggle-password {
  position: absolute;
  right: 7px;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  margin: 0;
  padding: 7px;
  border: none;
  background: transparent;
  color: #526b32;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toggle-password:hover {
  background: #f0f4e9;
  border-radius: 50%;
}

.toggle-password svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.forgot-link {
  display: block;
  text-align: right;
  margin-top: 10px;
  color: #526b32;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
}

#loginButton {
  width: 100%;
  margin-top: 25px;
  padding: 14px;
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
</style>
</head>

<body>

<div class="login-box">

  <div class="logo">M4NA</div>

  <div class="subtitle">
    Mechanics for New Age
  </div>

  <h2>Sign in to your account</h2>

  <form id="loginForm">

    <label for="email">Email address</label>
    <input
      type="email"
      id="email"
      name="email"
      autocomplete="username"
      required
    >

    <label for="password">Password</label>

    <
