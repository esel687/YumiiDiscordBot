import { NextResponse } from "next/server";
import { readSession, createSession, SESSION_COOKIE, type DiscordGuild } from "@/lib/session";

export const dynamic = "force-dynamic";

type OAuthTokenResponse = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
};

async function fetchGuilds(accessToken: string) {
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

  if (!response.ok) return null;
  return (await response.json()) as OAuthTokenResponse;
}

export async function GET() {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }

  try {
    let guildResponse = await fetchGuilds(session.accessToken);
    let responseToReturn = NextResponse.next();

    // Discord access tokens expire. Refresh them once automatically when Discord
    // rejects the current token, then persist the rotated refresh token in session.
    if (guildResponse.status === 401 && session.refreshToken) {
      const refreshed = await refreshDiscordToken(session.refreshToken);
      if (refreshed?.access_token) {
        const updatedSession = await createSession({
          id: session.id,
          username: session.username,
          global_name: session.global_name ?? null,
          avatar: session.avatar ?? null,
          accessToken: refreshed.access_token,
          refreshToken: refreshed.refresh_token ?? session.refreshToken,
        });
        responseToReturn = NextResponse.json({});
        responseToReturn.cookies.set(SESSION_COOKIE, updatedSession, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 604800,
        });
        guildResponse = await fetchGuilds(refreshed.access_token);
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

    const all = (await guildResponse.json()) as DiscordGuild[];
    const manageable = all
      .filter((guild) => {
        try {
          return guild.owner || (BigInt(guild.permissions) & 0x8n) === 0x8n;
        } catch {
          return false;
        }
      })
      .sort((a, b) => Number(b.owner) - Number(a.owner));

    const response = NextResponse.json(
      { guilds: manageable },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );

    const refreshedCookie = responseToReturn.cookies.get(SESSION_COOKIE);
    if (refreshedCookie) {
      response.cookies.set(SESSION_COOKIE, refreshedCookie.value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });
    }
    return response;
  } catch {
    return NextResponse.json({ error: "Discord-Verbindung fehlgeschlagen." }, { status: 502 });
  }
}
