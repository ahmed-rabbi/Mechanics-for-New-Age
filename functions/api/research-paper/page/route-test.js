export async function onRequestGet() {
  return Response.json(
    {
      success: true,
      message: "Research Paper page directory routing is working.",
      diagnostic: "M4NA-RESEARCH-PAGE-TEST"
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}
