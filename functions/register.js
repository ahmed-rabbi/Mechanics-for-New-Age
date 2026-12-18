export async function onRequest(context) {
  return new Response(null, {
    status: 302,
    headers: {
      "Location": "https://mechanicsfornewage.com/sign-up/",
      "Cache-Control": "no-store"
    }
  });
}
