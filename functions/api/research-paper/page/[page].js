async function verifyMember(request, env) {
  console.log("M4NA research config check", {
  hasKV: Boolean(env.M4NA_SESSIONS),
  hasSupabaseUrl: Boolean(env.SUPABASE_URL),
  hasNewSecret: Boolean(env.SUPABASE_SECRET_KEY),
  hasLegacySecret: Boolean(env.SUPABASE_SERVICE_ROLE_KEY)
});
  const supabaseKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

  if (!env.M4NA_SESSIONS || !env.SUPABASE_URL || !supabaseKey) {
    return { error: "service_unavailable", status: 503 };
  }

  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader.split(";").map(v => v.trim()).find(v => v.startsWith("m4na_session="));
  const sessionId = cookie ? cookie.substring("m4na_session=".length) : "";

  if (!/^[a-f0-9]{64}$/i.test(sessionId)) return { error: "unauthorized", status: 401 };

  const sessionData = await env.M4NA_SESSIONS.get("session:" + sessionId);
  if (!sessionData) return { error: "unauthorized", status: 401 };

  let session;
  try {
    session = JSON.parse(sessionData);
  } catch {
    return { error: "unauthorized", status: 401 };
  }

  const userId = session.user?.id;
  if (!userId) return { error: "unauthorized", status: 401 };

  const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");

  const headers = { apikey: supabaseKey };

  if (supabaseKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${supabaseKey}`;
  }

  const profileResponse = await fetch(
    `${supabaseUrl}/rest/v1/m4na_member_profiles?user_id=eq.${encodeURIComponent(userId)}&select=user_id,status`,
    { headers }
  );

  if (!profileResponse.ok) {
    return { error: "membership_verification_unavailable", status: 503 };
  }

  const profiles = await profileResponse.json();

  if (!profiles[0] || profiles[0].status !== "active") {
    await env.M4NA_SESSIONS.delete("session:" + sessionId);
    return { error: "unauthorized", status: 401 };
  }

  return { ok: true, supabaseUrl, headers };
}

function jsonError(error, status) {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function onRequestGet({ request, env, params }) {
  try {
    const auth = await verifyMember(request, env);

    if (!auth.ok) return jsonError(auth.error, auth.status);

    const n = Number(params.page);

    if (!Number.isInteger(n) || n < 1 || n > Number(env.M4NA_RESEARCH_PAPER_001_PAGES || 30)) {
      return new Response("Page not found", { status: 404 });
    }

    const cacheKey = "research-paper-001:en:v1";
    let paperData = await env.M4NA_SESSIONS.get(cacheKey);

    if (!paperData) {
      const storageResponse = await fetch(
        `${auth.supabaseUrl}/storage/v1/object/m4na-digital-library/research-paper-001-en.json`,
        { headers: auth.headers }
      );

      if (!storageResponse.ok) {
        return jsonError("Research paper content is not installed in private storage", 503);
      }

      paperData = await storageResponse.text();

      await env.M4NA_SESSIONS.put(cacheKey, paperData, { expirationTtl: 900 });
    }

    const data = JSON.parse(paperData);
    const page = data.pages?.[n - 1];

    if (!page) return new Response("Page not found", { status: 404 });

    return Response.json(
      {
        page: n,
        total_pages: data.pages.length,
        title: page.title,
        html: page.html
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
  } catch (e) {
    console.error("M4NA research page error", e);
    return jsonError("Unable to load research page", 500);
  }
}
