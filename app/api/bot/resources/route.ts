import { NextRequest, NextResponse } from "next/server";
import { hasLiveDashboardAccess } from "@/lib/discord-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId");
  if (!guildId || !await hasLiveDashboardAccess(guildId)) return NextResponse.json({ error: "Du benötigst Administrator-Berechtigungen auf diesem Discord-Server." }, { status: 403 });
  const base = process.env.MOONBOT_API_URL?.replace(/\\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const parsed = new URL(base);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error("Invalid API URL");
    const response = await fetch(`${base}/guilds/${guildId}/resources`, { headers: { "x-moonbot-secret": secret }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    return NextResponse.json(await response.json(), { status: response.status });
  } catch { return NextResponse.json({ error: "Discord-Kanäle und Rollen konnten nicht geladen werden. Prüfe, ob LunovaBot online ist." }, { status: 503 }); }
}
