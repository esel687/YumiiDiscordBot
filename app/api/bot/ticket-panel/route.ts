import { NextRequest, NextResponse } from "next/server";
import { hasLiveDashboardAccess } from "@/lib/discord-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId");
  if (!guildId || !await hasLiveDashboardAccess(guildId)) return NextResponse.json({ error: "Du benötigst Administrator-Berechtigungen auf diesem Discord-Server." }, { status: 403 });
  const base = process.env.MOONBOT_API_URL?.replace(/\\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const response = await fetch(base + "/guilds/" + guildId + "/actions/ticket-panel", { method: "POST", headers: { "x-moonbot-secret": secret }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    return NextResponse.json(await response.json(), { status: response.status });
  } catch { return NextResponse.json({ error: "LunovaBot-Botserver ist nicht erreichbar." }, { status: 503 }); }
}
