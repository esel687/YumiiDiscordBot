import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function verifyActivityUser(request: NextRequest, guildId: string) {
  const auth = request.headers.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._-]{20,4096})$/.exec(auth);
  if (!match || !/^\d{17,20}$/.test(guildId)) return null;
  const token = match[1];
  const botToken = process.env.DISCORD_TOKEN;
  if (!botToken) return null;
  try {
    const userResponse = await fetch("https://discord.com/api/v10/users/@me", {
      headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(6000)
    });
    if (!userResponse.ok) return null;
    const user = await userResponse.json() as { id?: string };
    if (!user.id || !/^\d{17,20}$/.test(user.id)) return null;
    const memberResponse = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${user.id}`, {
      headers: { Authorization: "Bot " + botToken }, cache: "no-store", signal: AbortSignal.timeout(6000)
    });
    if (!memberResponse.ok) return null;
    return { userId: user.id };
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId") || "";
  const identity = await verifyActivityUser(request, guildId);
  if (!identity) return NextResponse.json({ error: "Dein Discord-Konto konnte für diesen Server nicht bestätigt werden." }, { status: 403 });
  const base = process.env.MOONBOT_API_URL?.replace(/\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const response = await fetch(`${base}/guilds/${guildId}/music`, { headers: { "x-moonbot-secret": secret }, cache: "no-store", signal: AbortSignal.timeout(7000) });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch { return NextResponse.json({ error: "LunovaBot ist nicht erreichbar." }, { status: 503 }); }
}

export async function POST(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId") || "";
  const identity = await verifyActivityUser(request, guildId);
  if (!identity) return NextResponse.json({ error: "Dein Discord-Konto konnte für diesen Server nicht bestätigt werden." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  if (!["pause", "resume", "skip"].includes(body.action)) return NextResponse.json({ error: "Diese Aktion ist nicht erlaubt." }, { status: 400 });
  const base = process.env.MOONBOT_API_URL?.replace(/\/$/, "");
  const secret = process.env.MOONBOT_API_SECRET;
  if (!base || !secret) return NextResponse.json({ error: "Bot-Verbindung ist noch nicht konfiguriert." }, { status: 503 });
  try {
    const response = await fetch(`${base}/guilds/${guildId}/music/${body.action}`, {
      method: "POST", headers: { "x-moonbot-secret": secret, "Content-Type": "application/json" },
      body: JSON.stringify({ userId: identity.userId }), cache: "no-store", signal: AbortSignal.timeout(7000)
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch { return NextResponse.json({ error: "LunovaBot ist nicht erreichbar." }, { status: 503 }); }
}
