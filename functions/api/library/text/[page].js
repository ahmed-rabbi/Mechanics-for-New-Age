```javascript
export async function onRequestGet({ request, env, params }) {
  const noCache = {
    "Cache-Control": "no-store"
  };

  const unauthorized = () =>
    Response.json(
      {
        error: "Please sign in with your M4NA account to read this book."
      },
      {
        status: 401,
        headers: noCache
      }
    );

  try {
    // -----------------------------------------
    // 1. CHECK LIBRARY CONFIGURATION
    // -----------------------------------------

    const supabaseKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    if (
      !env.M4NA_SESSIONS ||
      !env.SUPABASE_URL ||
      !supabaseKey
    ) {
      return Response.json(
        { error: "Library service is not configured." },
        { status: 503, headers: noCache }
      );
    }

    const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

    // New Supabase secret keys are not JWTs.
    // Legacy service-role JWT keys require Bearer authorization.
    const supabaseHeaders = {
      "apikey": supabaseKey
    };

    if (!env.SUPABASE_SECRET_KEY) {
      supabaseHeaders["Authorization"] =
        "Bearer " + supabaseKey;
    }

    // -----------------------------------------
    // 2. VALIDATE PAGE NUMBER
    // -----------------------------------------

    const pageNumber = Number(params.page);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 363
    ) {
      return new Response("Page not found.", {
        status: 404,
        headers: noCache
      });
    }

    // -----------------------------------------
    // 3. VERIFY EXISTING M4NA SESSION
    // -----------------------------------------

    const cookieHeader = request.headers.get("Cookie") || "";

    const sessionCookie = cookieHeader
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith("m4na_session="));

    const sessionId = sessionCookie
      ? sessionCookie.substring("m4na_session=".length)
      : "";

    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      return unauthorized();
    }

    const sessionData = await env.M4NA_SESSIONS.get(
      "session:" + sessionId
    );

    if (!sessionData) {
      return unauthorized();
    }

    const session = JSON.parse(sessionData);
    const userId = session.user?.id;

    if (!userId) {
      return unauthorized();
    }

    // -----------------------------------------
    // 4. VERIFY ACTIVE CENTRAL MEMBERSHIP
    // -----------------------------------------

    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/m4na_member_profiles` +
      `?user_id=eq.${encodeURIComponent(userId)}` +
      `&select=user_id,status`,
      {
        headers: supabaseHeaders
      }
    );

    if (!profileResponse.ok) {
      console.error(
        "M4NA membership verification failed:",
        profileResponse.status,
        await profileResponse.text()
      );

      return Response.json(
        { error: "Unable to verify membership." },
        { status: 503, headers: noCache }
      );
    }

    const profiles = await profileResponse.json();
    const profile = profiles[0];

    if (!profile || profile.status !== "active") {
      await env.M4NA_SESSIONS.delete(
        "session:" + sessionId
      );

      return unauthorized();
    }

    // -----------------------------------------
    // 5. RETRIEVE BOOK TEXT FROM PRIVATE STORAGE
    // -----------------------------------------

    const cacheKey = "library:text:en:363-preview:v1";

    let bookData = await env.M4NA_SESSIONS.get(cacheKey);

    if (!bookData) {
      const storagePath =
        "classical-mechanics-m4na-text-363-staging/m4na-book-text-en.json";

      const encodedPath = storagePath
        .split("/")
        .map(encodeURIComponent)
        .join("/");

      const bookResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/m4na-digital-library/${encodedPath}`,
        {
          headers: supabaseHeaders
        }
      );

      if (!bookResponse.ok) {
        console.error(
          "Book text retrieval failed:",
          bookResponse.status,
          await bookResponse.text()
        );

        return Response.json(
          { error: "Book text is temporarily unavailable." },
          { status: 503, headers: noCache }
        );
      }

      bookData = await bookResponse.text();

      await env.M4NA_SESSIONS.put(
        cacheKey,
        bookData,
        { expirationTtl: 3600 }
      );
    }

    // -----------------------------------------
    // 6. EXTRACT REQUESTED PAGE
    // -----------------------------------------

    const book = JSON.parse(bookData);

    if (!Array.isArray(book.pages)) {
      throw new Error("Invalid book text structure.");
    }

    const page = book.pages.find(
      item => Number(item.pdf_page) === pageNumber
    );

    if (!page) {
      return new Response("Page not found.", {
        status: 404,
        headers: noCache
      });
    }

    // -----------------------------------------
    // 7. RETURN ENGLISH PAGE
    // -----------------------------------------

    return Response.json(
      {
        pdf_page: pageNumber,
        text_en: page.text_en || ""
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );

  } catch (error) {
    console.error(
      "M4NA book text error:",
      error.message
    );

    return Response.json(
      { error: "Unable to retrieve book text." },
      {
        status: 500,
        headers: noCache
      }
    );
  }
}
```
