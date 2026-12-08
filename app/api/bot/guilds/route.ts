import { NextResponse } from "next/server";
import {
  readSession,
  createSession,
  SESSION_COOKIE,
  type DiscordGuild,
} from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type OAuthTokenResponse = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
};

async function fetchUserGuilds(accessToken: string) {
  return fetch("https://discord.com/api/v10/users/@me/guilds?limit=200", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
}

async function refreshDiscordToken(refreshToken: string): Promise<OAuthTokenResponse | null> {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const response = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("LunovaBot bot-guild token refresh failed:", response.status);
    return null;
  }

  return (await response.json()) as OAuthTokenResponse;
}

export async function GET() {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }

  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "DISCORD_TOKEN fehlt." }, { status: 503 });
  }

  let accessToken = session.accessToken;
  let rotatedRefreshToken: string | undefined;
  let guildResponse: Response;

  try {
    guildResponse = await fetchUserGuilds(accessToken);

    if (guildResponse.status === 401 && session.refreshToken) {
      const refreshed = await refreshDiscordToken(session.refreshToken);
      if (refreshed?.access_token) {
        accessToken = refreshed.access_token;
        rotatedRefreshToken = refreshed.refresh_token ?? session.refreshToken;
        guildResponse = await fetchUserGuilds(accessToken);
      }
    }

    if (!guildResponse.ok) {
      if (guildResponse.status === 401) {
        return NextResponse.json(
          { error: "Discord-Anmeldung abgelaufen. Bitte melde dich erneut an." },
          { status: 401 },
        );
      }
      return NextResponse.json(
        { error: "Discord konnte deine Serverliste gerade nicht laden.", discordStatus: guildResponse.status },
        { status: 502 },
      );
    }

    const guilds = (await guildResponse.json()) as DiscordGuild[];
    const manageable = guilds.filter((guild) => {
      try {
        return guild.owner || (BigInt(guild.permissions) & 0x8n) === 0x8n;
      } catch {
        return false;
      }
    });

    const ids: string[] = [];
    for (let i = 0; i < manageable.length; i += 5) {
      const batch = manageable.slice(i, i + 5);
      const found = await Promise.all(
        batch.map(async (guild) => {
          const response = await fetch(`https://discord.com/api/v10/guilds/${guild.id}`, {
            headers: { Authorization: `Bot ${token}` },
            cache: "no-store",
          });
          if (response.status === 200) return guild.id;
          if (response.status === 404) return null;
          throw new Error(`Discord bot guild lookup returned ${response.status}`);
        }),
      );
      ids.push(...found.filter((id): id is string => Boolean(id)));
    }

    const response = NextResponse.json(
      { guildIds: ids },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );

    if (rotatedRefreshToken) {
      const updatedSession = await createSession({
        id: session.id,
        username: session.username,
        global_name: session.global_name ?? null,
        avatar: session.avatar ?? null,
        accessToken,
        refreshToken: rotatedRefreshToken,
      });
      response.cookies.set(SESSION_COOKIE, updatedSession, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });
    }

    return response;
  } catch (error) {
    console.error("LunovaBot guild lookup error", error);
    return NextResponse.json(
      { error: "Discord-Verbindung fehlgeschlagen." },
      { status: 502 },
    );
  }
}
