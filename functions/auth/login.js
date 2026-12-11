export async function onRequest(context) {
  const env = context.env || {};

  return Response.json(
    {
      diagnostic: true,
      hasClientId: Boolean(env.MINIORANGE_CLIENT_ID),
      hasClientSecret: Boolean(env.MINIORANGE_CLIENT_SECRET),
      availableBindings: Object.keys(env)
    },
    {
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}
