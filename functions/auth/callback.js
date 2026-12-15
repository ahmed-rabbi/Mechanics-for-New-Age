export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const requestUrl = new URL(request.url);

  const allowedHosts = [
    "m4na-research.pages.dev",
    "research-paper-001-install.m4na-research.pages.dev"
  ];

  const SESSION_TTL = 90 * 24 * 60 * 60;

  const clearStateCookie =
    "m4na_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0";

  function errorResponse(message, status = 400) {
    return new Response(message, {
      status,
      headers: {
        "Set-Cookie": clearStateCookie,
        "Cache-Control": "no-store"
      }
    });
  }

  function normalizeEmail(value) {
    return typeof value === "string"
      ? value.trim().toLowerCase()
      : "";
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function secureCompare(a, b) {
    if (
      typeof a !== "string" ||
      typeof b !== "string" ||
      !a ||
      a.length !== b.length
    ) {
      return false;
    }

    let difference = 0;

    for (let i = 0; i < a.length; i++) {
      difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return difference === 0;
  }

  try {
    // 1. Validate authentication host.

    if (!allowedHosts.includes(requestUrl.hostname)) {
      return new Response("Invalid authentication host.", {
        status: 403
      });
    }

    // 2. Check required environment variables.

    const supabaseUrl =
      (env.SUPABASE_URL || "").replace(/\/+$/, "");

    const secretKey = env.SUPABASE_SECRET_KEY || "";
    const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || "";

    const supabaseKey = secretKey || serviceRoleKey;

    const missing = [];

    if (!env.MINIORANGE_CLIENT_ID) {
      missing.push("MINIORANGE_CLIENT_ID");
    }

    if (!env.MINIORANGE_CLIENT_SECRET) {
      missing.push("MINIORANGE_CLIENT_SECRET");
    }

    if (!env.M4NA_SESSIONS) {
      missing.push("M4NA_SESSIONS");
    }

    if (!supabaseUrl) {
      missing.push("SUPABASE_URL");
    }

    if (!supabaseKey) {
      missing.push(
        "SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY"
      );
    }

    if (missing.length) {
      console.error("Missing configuration:", missing);

      return errorResponse(
        "M4NA configuration is missing: " + missing.join(", "),
        503
      );
    }

    // 3. Verify OAuth state.

    const redirectUri = requestUrl.origin + "/auth/callback";

    const code = requestUrl.searchParams.get("code");
    const returnedState = requestUrl.searchParams.get("state");

    const cookieHeader = request.headers.get("Cookie") || "";

    const stateCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_oauth_state="));

    const savedState = stateCookie
      ? stateCookie.substring("m4na_oauth_state=".length)
      : "";

    if (!secureCompare(savedState, returnedState)) {
      return errorResponse(
        "Login verification failed. Please try again."
      );
    }

    if (!code) {
      return errorResponse(
        "Authorization code was not received."
      );
    }

    // 4. Exchange WordPress authorization code.

    const tokenResponse = await fetch(
      wordpressUrl + "/wp-json/moserver/token",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json"
        },

        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: env.MINIORANGE_CLIENT_ID,
          client_secret: env.MINIORANGE_CLIENT_SECRET,
          redirect_uri: redirectUri
        })
      }
    );

    if (!tokenResponse.ok) {
      console.error(
        "WordPress token error:",
        tokenResponse.status,
        await tokenResponse.text()
      );

      return errorResponse(
        "WordPress token verification failed.",
        502
      );
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return errorResponse(
        "WordPress did not provide an access token.",
        502
      );
    }

    // 5. Retrieve authenticated WordPress member.

    const profileResponse = await fetch(
      wordpressUrl + "/wp-json/moserver/resource",
      {
        headers: {
          "Authorization": "Bearer " + tokenData.access_token,
          "Accept": "application/json"
        }
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "WordPress profile error:",
        profileResponse.status,
        await profileResponse.text()
      );

      return errorResponse(
        "Could not retrieve the WordPress member profile.",
        502
      );
    }

    const wordpressProfile = await profileResponse.json();

    const wordpressUserId = Number(wordpressProfile?.id);

    const email = normalizeEmail(
      wordpressProfile?.email ||
      wordpressProfile?.user_email ||
      wordpressProfile?.user?.email
    );

    if (
      !Number.isSafeInteger(wordpressUserId) ||
      wordpressUserId <= 0 ||
      !validEmail(email)
    ) {
      console.error(
        "Incomplete WordPress profile:",
        Object.keys(wordpressProfile || {})
      );

      return errorResponse(
        "The WordPress member profile does not contain a valid ID and email.",
        502
      );
    }

    const displayName = String(
      wordpressProfile?.display_name ||
      wordpressProfile?.name ||
      wordpressProfile?.user_login ||
      email
    ).trim();

    // 6. Prepare Supabase API headers.

    const supabaseHeaders = {
      "apikey": supabaseKey,
      "Content-Type": "application/json",
      "Accept": "application/json"
    };

    if (!secretKey && serviceRoleKey) {
      supabaseHeaders.Authorization =
        "Bearer " + serviceRoleKey;
    }

    async function supabaseRequest(path, options = {}) {
      return fetch(supabaseUrl + path, {
        ...options,

        headers: {
          ...supabaseHeaders,
          ...(options.headers || {})
        }
      });
    }

    // 7. Find central M4NA profile.

    async function findProfile(field, value) {
      const path =
        "/rest/v1/m4na_member_profiles?" +
        field + "=eq." + encodeURIComponent(String(value)) +
        "&select=id,user_id,wordpress_user_id,display_name,email,status,is_approved";

      const response = await supabaseRequest(path);

      if (!response.ok) {
        console.error(
          "Profile lookup failed:",
          response.status,
          await response.text()
        );

        throw new Error(
          "Central M4NA profile lookup failed."
        );
      }

      const rows = await response.json();

      if (!Array.isArray(rows)) {
        throw new Error(
          "Invalid central profile response."
        );
      }

      if (rows.length > 1) {
        throw new Error(
          "Multiple central profiles matched this identity."
        );
      }

      return rows.length === 1 ? rows[0] : null;
    }

    // 8. Find existing Supabase Auth account by email.

    async function findAuthUserByEmail(targetEmail) {
      const perPage = 100;

      for (let page = 1; page <= 100; page++) {
        const response = await supabaseRequest(
          "/auth/v1/admin/users?page=" +
          page +
          "&per_page=" +
          perPage
        );

        if (!response.ok) {
          console.error(
            "Auth lookup failed:",
            response.status,
            await response.text()
          );

          throw new Error(
            "Unable to check existing central authentication accounts."
          );
        }

        const result = await response.json();

        const users = Array.isArray(result)
          ? result
          : result?.users;

        if (!Array.isArray(users)) {
          throw new Error(
            "Invalid Supabase Auth user-list response."
          );
        }

        const matches = users.filter(
          user => normalizeEmail(user.email) === targetEmail
        );

        if (matches.length > 1) {
          throw new Error(
            "Multiple central Auth accounts have this email."
          );
        }

        if (matches.length === 1) {
          return matches[0];
        }

        if (users.length < perPage) {
          return null;
        }
      }

      throw new Error(
        "Auth account search reached its safety limit."
      );
    }

    // 9. Verify an existing Auth account by ID.

    async function findAuthUserById(userId) {
      const response = await supabaseRequest(
        "/auth/v1/admin/users/" +
        encodeURIComponent(String(userId))
      );

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        console.error(
          "Auth identity verification failed:",
          response.status,
          await response.text()
        );

        throw new Error(
          "Unable to verify the existing central authentication identity."
        );
      }

      const result = await response.json();

      const user = result?.user || result;

      return user?.id ? user : null;
    }

    // 10. Create Auth account if it does not exist.

    async function createAuthUser(targetEmail) {
      const bytes = crypto.getRandomValues(
        new Uint8Array(48)
      );

      const temporaryPassword = Array.from(bytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

      const response = await supabaseRequest(
        "/auth/v1/admin/users",
        {
          method: "POST",

          body: JSON.stringify({
            email: targetEmail,
            password: temporaryPassword,
            email_confirm: true,

            user_metadata: {
              display_name: displayName,
              wordpress_user_id: wordpressUserId
            }
          })
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error(
          "Auth account creation failed:",
          response.status,
          result
        );

        // Recheck in case another callback created the account.

        const existing = await findAuthUserByEmail(targetEmail);

        if (existing) {
          return existing;
        }

        throw new Error(
          "Unable to create the central M4NA authentication account."
        );
      }

      const user = result?.user || result;

      if (!user?.id) {
        throw new Error(
          "Supabase did not return the new Auth user ID."
        );
      }

      return user;
    }

    // 11. Find profile by WordPress ID first, then email.

    let member = await findProfile(
      "wordpress_user_id",
      wordpressUserId
    );

        if (!member) {
      member = await findProfile("email", email);
    }

    // Reject inactive existing members before provisioning or linking.

    if (member && member.status !== "active") {
      return errorResponse(
        "Your M4NA membership is not currently active.",
        403
      );
    }

    // 12. Protect existing WordPress account links.
    if (
      member?.wordpress_user_id != null &&
      Number(member.wordpress_user_id) !== wordpressUserId
    ) {
      return errorResponse(
        "This central M4NA profile is already linked to another WordPress account.",
        403
      );
    }

    // A stored profile email must agree with WordPress email.

    if (
      member &&
      normalizeEmail(member.email) &&
      normalizeEmail(member.email) !== email
    ) {
      return errorResponse(
        "Your WordPress email does not match your central M4NA profile email. Please contact M4NA support.",
        403
      );
    }

    // 13. Verify or find the correct Auth identity.

    let authUser = null;

    if (member?.user_id) {
      authUser = await findAuthUserById(member.user_id);

      if (
        authUser &&
        normalizeEmail(authUser.email) !== email
      ) {
        return errorResponse(
          "The linked central authentication email does not match your WordPress email. Login stopped for security.",
          403
        );
      }
    }

    if (!authUser) {
      authUser = await findAuthUserByEmail(email);
    }

    if (!authUser) {
      authUser = await createAuthUser(email);
    }

    if (
      !authUser?.id ||
      normalizeEmail(authUser.email) !== email
    ) {
      return errorResponse(
        "The central authentication identity could not be verified against your WordPress email.",
        403
      );
    }

    // 14. Link an existing profile.

    if (member) {
      const updateData = {};

      if (member.wordpress_user_id == null) {
        updateData.wordpress_user_id = wordpressUserId;
      }

      if (member.user_id !== authUser.id) {
        updateData.user_id = authUser.id;
      }

      if (!normalizeEmail(member.email)) {
        updateData.email = email;
      }

      if (!String(member.display_name || "").trim()) {
        updateData.display_name = displayName;
      }

      if (Object.keys(updateData).length > 0) {
        let updatePath =
          "/rest/v1/m4na_member_profiles?id=eq." +
          encodeURIComponent(String(member.id));

        // Do not overwrite a WordPress link created concurrently.
        if (member.wordpress_user_id == null) {
          updatePath += "&wordpress_user_id=is.null";
        }

        const updateResponse = await supabaseRequest(
          updatePath,
          {
            method: "PATCH",

            headers: {
              "Prefer": "return=representation"
            },

            body: JSON.stringify(updateData)
          }
        );

        if (!updateResponse.ok) {
          console.error(
            "Profile linking failed:",
            updateResponse.status,
            await updateResponse.text()
          );

          throw new Error(
            "Unable to link your existing M4NA profile."
          );
        }

        const rows = await updateResponse.json();

        if (!Array.isArray(rows) || rows.length !== 1) {
          throw new Error(
            "The linked M4NA profile could not be verified. It may have changed concurrently."
          );
        }

        member = rows[0];
      }
    } else {
      // 15. Create a new central M4NA profile.

      const insertResponse = await supabaseRequest(
        "/rest/v1/m4na_member_profiles",
        {
          method: "POST",

          headers: {
            "Prefer": "return=representation"
          },

          body: JSON.stringify({
            user_id: authUser.id,
            wordpress_user_id: wordpressUserId,
            display_name: displayName,
            email: email,
            is_approved: false,
            status: "active"
          })
        }
      );

      if (!insertResponse.ok) {
        console.error(
          "New profile creation failed:",
          insertResponse.status,
          await insertResponse.text()
        );

        // Recover only if the same WordPress profile now exists.

        member = await findProfile(
          "wordpress_user_id",
          wordpressUserId
        );

        if (!member) {
          throw new Error(
            "Unable to create your central M4NA member profile."
          );
        }
      } else {
        const rows = await insertResponse.json();

        if (!Array.isArray(rows) || rows.length !== 1) {
          throw new Error(
            "The new M4NA member profile could not be verified."
          );
        }

        member = rows[0];
      }
    }

    // 16. Final identity checks before granting access.

    if (
      !member ||
      Number(member.wordpress_user_id) !== wordpressUserId ||
      member.user_id !== authUser.id ||
      normalizeEmail(member.email) !== email
    ) {
      return errorResponse(
        "Your WordPress, M4NA profile and central authentication identities do not match. Login stopped for security.",
        403
      );
    }

    // Preserve the existing active-membership rule.

    if (member.status !== "active") {
      return errorResponse(
        "Your M4NA membership is not currently active.",
        403
      );
    }

    if (!String(member.display_name || "").trim()) {
      return errorResponse(
        "Your M4NA profile requires a display name.",
        403
      );
    }

    // 17. Create the 90-day M4NA session.

    const sessionBytes = crypto.getRandomValues(
      new Uint8Array(32)
    );

    const sessionId = Array.from(sessionBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const now = Date.now();

    const centralUser = {
      id: member.user_id,
      wordpress_user_id: wordpressUserId,
      name: member.display_name,
      email: member.email
    };

    await env.M4NA_SESSIONS.put(
      "session:" + sessionId,

      JSON.stringify({
        user: centralUser,
        createdAt: now,
        lastRenewedAt: now
      }),

      {
        expirationTtl: SESSION_TTL
      }
    );

    // 18. Complete login.

    const responseHeaders = new Headers({
      "Location": new URL(
        "/dashboard",
        request.url
      ).toString(),

      "Set-Cookie":
        "m4na_session=" +
        sessionId +
        "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" +
        SESSION_TTL,

      "Cache-Control": "no-store"
    });

    responseHeaders.append(
      "Set-Cookie",
      clearStateCookie
    );

    return new Response(null, {
      status: 302,
      headers: responseHeaders
    });

  } catch (error) {
    console.error(
      "M4NA OAuth callback error:",
      error?.message || "Unknown error"
    );

    return errorResponse(
      "M4NA authentication failed: " +
      (error?.message || "Unknown error"),
      500
    );
  }
}
