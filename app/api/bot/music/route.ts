import { NextRequest, NextResponse } from "next/server";
import { hasLiveDashboardAccess } from "@/lib/discord-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId");
  if (!guildId || !await hasLiveDashboardAccess(guildId)) {
    return NextResponse.json({ error: "Du benötigst Administrator-Berechtigungen auf diesem Discord-Server." }, { status: 403 });
  }

  const base = process.env.MOONBOT_API_URL?.replace(/\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });

  try {
    const parsed = new URL(base);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return NextResponse.json({ error: "Die Bot-Verbindung ist ungültig konfiguriert." }, { status: 503 });
    }
    const response = await fetch(`${base}/guilds/${guildId}/music`, {
      headers: { "x-moonbot-secret": secret },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, {
      status: response.status,
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ error: "LunovaBot-Botserver ist nicht erreichbar." }, { status: 503 });
  }
}
