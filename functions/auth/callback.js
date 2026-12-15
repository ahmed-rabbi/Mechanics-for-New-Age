export async function onRequest(context) {
  const { request, env } = context;

  const wordpressUrl = "https://mechanicsfornewage.com";
  const requestUrl = new URL(request.url);

  const allowedHosts = [
    "m4na-research.pages.dev",
    "research-paper-001-install.m4na-research.pages.dev"
  ];

  if (!allowedHosts.includes(requestUrl.hostname)) {
    return new Response("Invalid authentication host.", {
      status: 403
    });
  }

  const redirectUri = requestUrl.origin + "/auth/callback";
  const SESSION_TTL = 90 * 24 * 60 * 60;

  const supabaseUrl = (env.SUPABASE_URL || "").replace(/\/+$/, "");

  const supabaseSecret =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY;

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

  function secureCompare(a, b) {
    if (!a || !b || a.length !== b.length) return false;

    let difference = 0;

    for (let i = 0; i < a.length; i++) {
      difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return difference === 0;
  }

  function normalizeEmail(value) {
    return typeof value === "string"
      ? value.trim().toLowerCase()
      : "";
  }

  try {
    const missingSettings = [];

    if (!env.MINIORANGE_CLIENT_ID)
      missingSettings.push("MINIORANGE_CLIENT_ID");

    if (!env.MINIORANGE_CLIENT_SECRET)
      missingSettings.push("MINIORANGE_CLIENT_SECRET");

    if (!env.M4NA_SESSIONS)
      missingSettings.push("M4NA_SESSIONS");

    if (!env.SUPABASE_URL)
      missingSettings.push("SUPABASE_URL");

    if (!supabaseSecret)
      missingSettings.push(
        "SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY"
      );

    if (missingSettings.length) {
      console.error("M4NA missing configuration:", missingSettings);

      return errorResponse(
        "M4NA configuration is missing: " +
        missingSettings.join(", "),
        503
      );
    }

    const url = new URL(request.url);

    const code = url.searchParams.get("code");
    const returnedState = url.searchParams.get("state");

    const cookies = request.headers.get("Cookie") || "";

    const stateCookie = cookies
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

    // --------------------------------------------------
    // 1. Exchange WordPress authorization code.
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 2. Retrieve authenticated WordPress member.
    // --------------------------------------------------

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
      !email ||
      !email.includes("@")
    ) {
      console.error(
        "Incomplete WordPress profile. Available fields:",
        Object.keys(wordpressProfile || {})
      );

      return errorResponse(
        "The WordPress member profile does not contain a valid ID and email.",
        502
      );
    }

    const displayName =
      String(
        wordpressProfile?.display_name ||
        wordpressProfile?.name ||
        wordpressProfile?.user_login ||
        email
      ).trim();

    // --------------------------------------------------
    // 3. Prepare Supabase administration requests.
    // --------------------------------------------------

    const headers = {
      "apikey": supabaseSecret,
      "Authorization": "Bearer " + supabaseSecret,
      "Content-Type": "application/json",
      "Accept": "application/json"
    };

    async function supabaseRequest(path, options = {}) {
      return fetch(supabaseUrl + path, {
        ...options,
        headers: {
          ...headers,
          ...(options.headers || {})
        }
      });
    }

    // Find one profile using an exact field match.
    async function findProfile(field, value) {
      const query =
        "/rest/v1/m4na_member_profiles?" +
        field + "=eq." + encodeURIComponent(String(value)) +
        "&select=id,user_id,wordpress_user_id,display_name,email,status,is_approved";

      const response = await supabaseRequest(query);

      if (!response.ok) {
        console.error(
          "Profile lookup failed:",
          response.status,
          await response.text()
        );

        throw new Error("Central M4NA profile lookup failed.");
      }

      const rows = await response.json();

      if (!Array.isArray(rows)) {
        throw new Error("Invalid central profile response.");
      }

      if (rows.length > 1) {
        throw new Error(
          "Multiple central profiles matched the same identity."
        );
      }

      return rows.length === 1 ? rows[0] : null;
    }

    // --------------------------------------------------
    // 4. Find existing Supabase Auth account by email.
    // --------------------------------------------------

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
            "Supabase Auth user lookup failed:",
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
          : result.users;

        if (!Array.isArray(users)) {
          throw new Error(
            "Invalid Supabase Auth user-list response."
          );
        }

        const match = users.find(
          user => normalizeEmail(user.email) === targetEmail
        );

        if (match) return match;

        if (users.length < perPage) return null;
      }

      throw new Error(
        "Auth account search reached its safety limit."
      );
    }

    // --------------------------------------------------
    // 5. Create Supabase Auth account when necessary.
    // --------------------------------------------------

    async function createAuthUser(targetEmail) {
      const temporaryPassword = Array.from(
        crypto.getRandomValues(new Uint8Array(48))
      )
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

      const result = await response.json();

      if (!response.ok) {
        console.error(
          "Supabase Auth account creation failed:",
          response.status,
          result
        );

        // Another request may have created the account.
        // Check again before reporting an error.
        const existing = await findAuthUserByEmail(targetEmail);

        if (existing) return existing;

        throw new Error(
          "Unable to create the central M4NA authentication account."
        );
      }

      if (!result.id) {
        throw new Error(
          "Supabase did not return the new authentication user ID."
        );
      }

      return result;
    }

    // --------------------------------------------------
    // 6. Find existing M4NA profile.
    // --------------------------------------------------

    let member = await findProfile(
      "wordpress_user_id",
      wordpressUserId
    );

    if (!member) {
      member = await findProfile("email", email);
    }

    // --------------------------------------------------
    // 7. Reuse or create the central Auth identity.
    // --------------------------------------------------

    let authUser;

    if (member) {
      // Never overwrite a different WordPress link.
      if (
        member.wordpress_user_id !== null &&
        Number(member.wordpress_user_id) !== wordpressUserId
      ) {
        return errorResponse(
          "This central M4NA profile is already linked to another WordPress account.",
          403
        );
      }

      if (member.user_id) {
        // Preserve the existing central identity.
        authUser = { id: member.user_id };
      } else {
        // Profile exists but has no linked Auth identity.
        authUser = await findAuthUserByEmail(email);

        if (!authUser) {
          authUser = await createAuthUser(email);
        }
      }
    } else {
      // No matching central profile.
      // Check whether the Auth identity already exists.
      authUser = await findAuthUserByEmail(email);

      if (!authUser) {
        authUser = await createAuthUser(email);
      }
    }

    if (!authUser?.id) {
      throw new Error(
        "The central authentication identity could not be verified."
      );
    }

    // --------------------------------------------------
    // 8. Create or link the M4NA member profile.
    // --------------------------------------------------

    if (member) {
      const updateData = {};

      if (member.wordpress_user_id === null) {
        updateData.wordpress_user_id = wordpressUserId;
      }

      if (!member.user_id) {
        updateData.user_id = authUser.id;
      }

      if (!member.email) {
        updateData.email = email;
      }

      if (!member.display_name) {
        updateData.display_name = displayName;
      }

      if (Object.keys(updateData).length > 0) {
        const updateResponse = await supabaseRequest(
          "/rest/v1/m4na_member_profiles?id=eq." +
          encodeURIComponent(String(member.id)),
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
      }

      member.user_id = member.user_id || authUser.id;
      member.wordpress_user_id = wordpressUserId;
      member.email = member.email || email;
      member.display_name = member.display_name || displayName;

    } else {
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
          "New M4NA profile creation failed:",
          insertResponse.status,
          await insertResponse.text()
        );

        throw new Error(
          "Unable to create your central M4NA member profile."
        );
      }

      const inserted = await insertResponse.json();

      if (!Array.isArray(inserted) || inserted.length !== 1) {
        throw new Error(
          "The new M4NA member profile could not be verified."
        );
      }

      member = inserted[0];
    }

    // --------------------------------------------------
    // 9. Verify active membership.
    // --------------------------------------------------

    if (!member.user_id) {
      return errorResponse(
        "Your central M4NA identity is incomplete.",
        403
      );
    }

    if (member.status !== "active") {
      return errorResponse(
        "Your M4NA membership is not currently active.",
        403
      );
    }

    if (!member.display_name) {
      return errorResponse(
        "Your M4NA profile requires a display name.",
        403
      );
    }

    // --------------------------------------------------
    // 10. Create secure 90-day M4NA session.
    // --------------------------------------------------

    const randomBytes = new Uint8Array(32);

    crypto.getRandomValues(randomBytes);

    const sessionId = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

    const now = Date.now();

    const centralUser = {
      id: member.user_id,
      wordpress_user_id: wordpressUserId,
      name: member.display_name,
      email: member.email || email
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

    // --------------------------------------------------
    // 11. Complete login.
    // --------------------------------------------------

    const responseHeaders = new Headers({
      "Location": new URL(
        "/dashboard",
        request.url
      ).toString(),

      "Set-Cookie":
        "m4na_session=" + sessionId +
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
      error.message
    );

    return errorResponse(
      "M4NA authentication failed: " + error.message,
      500
    );
  }
}
