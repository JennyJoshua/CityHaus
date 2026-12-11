export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return Response.json(
    {
      status: "ok",
      service: "cityhaus-web",
      environment: process.env.NODE_ENV ?? "unknown",
      supabaseConfigured,
      dataMode: "not-connected"
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" }
    }
  );
}
