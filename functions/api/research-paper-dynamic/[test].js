export async function onRequestGet({ params }) {
  return Response.json(
    {
      success: true,
      message: "Dynamic route is working.",
      received_parameter: params.test,
      diagnostic: "M4NA-DYNAMIC-ROUTE-TEST"
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}
