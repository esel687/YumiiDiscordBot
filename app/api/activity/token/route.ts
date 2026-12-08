import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) return NextResponse.json({ error: "Discord-OAuth ist noch nicht konfiguriert." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.code !== "string" || body.code.length < 10 || body.code.length > 2000) {
    return NextResponse.json({ error: "Ungültiger Discord-Autorisierungscode." }, { status: 400 });
  }
  try {
    const response = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code: body.code,
        redirect_uri: "https://127.0.0.1"
      }),
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.access_token !== "string") {
      return NextResponse.json({ error: "Discord konnte die Aktivität nicht autorisieren." }, { status: 401 });
    }
    return NextResponse.json({ access_token: data.access_token }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Discord ist gerade nicht erreichbar." }, { status: 502 });
  }
}
