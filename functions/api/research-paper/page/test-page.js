export async function onRequestGet({ params }) {
  return Response.json({
    success: true,
    message: "Replacement page endpoint works.",
    diagnostic: "M4NA-REPLACEMENT-PAGE-TEST"
  });
}
