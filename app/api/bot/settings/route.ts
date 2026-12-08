import { NextRequest, NextResponse } from "next/server";
import { hasLiveDashboardAccess } from "@/lib/discord-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorizedGuild(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId");
  if (!guildId || !await hasLiveDashboardAccess(guildId)) return null;
  return { guildId };
}

function config() {
  const base = process.env.MOONBOT_API_URL?.replace(/\\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return null;
  try {
    const parsed = new URL(base);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
  } catch { return null; }
  return { base, secret };
}

export async function GET(request: NextRequest) {
  const access = await authorizedGuild(request);
  if (!access) return NextResponse.json({ error: "Du benötigst Administrator-Berechtigungen auf diesem Discord-Server." }, { status: 403 });
  const api = config();
  if (!api) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const response = await fetch(`${api.base}/guilds/${access.guildId}/settings`, { headers: { "x-moonbot-secret": api.secret }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    return NextResponse.json(await response.json(), { status: response.status });
  } catch { return NextResponse.json({ error: "LunovaBot-Botserver ist nicht erreichbar." }, { status: 503 }); }
}

export async function PUT(request: NextRequest) {
  const access = await authorizedGuild(request);
  if (!access) return NextResponse.json({ error: "Du benötigst Administrator-Berechtigungen auf diesem Discord-Server." }, { status: 403 });
  const api = config();
  if (!api) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const body = await request.json();
    if (!body || typeof body.settings !== "object" || body.settings === null || Array.isArray(body.settings)) return NextResponse.json({ error: "Ungültige Einstellungen." }, { status: 400 });
    const response = await fetch(`${api.base}/guilds/${access.guildId}/settings`, { method: "PUT", headers: { "content-type": "application/json", "x-moonbot-secret": api.secret }, body: JSON.stringify({ settings: body.settings }), cache: "no-store", signal: AbortSignal.timeout(8000) });
    return NextResponse.json(await response.json(), { status: response.status });
  } catch { return NextResponse.json({ error: "LunovaBot-Botserver ist nicht erreichbar." }, { status: 503 }); }
}
