import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }

  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "DISCORD_TOKEN fehlt." }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const input = Array.isArray(body.guildIds) ? body.guildIds : [];
    const guildIds = [...new Set(input.filter(
      (id: unknown): id is string => typeof id === "string" && /^\d{17,20}$/.test(id)
    ))].slice(0, 200);

    const installedIds: string[] = [];
    // Check several guilds concurrently to avoid waiting for one Discord request
    // after another, while keeping concurrency bounded.
    for (let i = 0; i < guildIds.length; i += 10) {
      const batch = guildIds.slice(i, i + 10);
      const results = await Promise.all(batch.map(async (guildId) => {
        const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, {
          headers: { Authorization: `Bot ${token}` },
          cache: "no-store",
        });
        if (response.status === 200) return guildId;
        if (response.status === 404) return null;
        throw new Error(`Discord bot guild lookup returned ${response.status}`);
      }));
      installedIds.push(...results.filter((id): id is string => id !== null));
    }

    return NextResponse.json(
      { guildIds: installedIds },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  } catch (error) {
    console.error("LunovaBot guild lookup error", error);
    return NextResponse.json(
      { error: "Discord-Verbindung fehlgeschlagen." },
      { status: 502 },
    );
  }
}
