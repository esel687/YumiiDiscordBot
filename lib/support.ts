import "server-only";

export const SUPPORT_OWNER_ID = "1024365640347304026";
export const SUPPORT_GUILD_ID = "1573845890039414934";

type DbOptions = { method?: string; body?: unknown; prefer?: string };
type SessionIdentity = { id: string; username?: string; global_name?: string | null };

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPPORT_DATABASE_NOT_CONFIGURED");
  return { url: url.replace(/\/$/, ""), key };
}

export async function supportDb<T = any>(tablePath: string, options: DbOptions = {}): Promise<T> {
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${tablePath.replace(/^\//, "")}`, {
    method: options.method || "GET",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    cache: "no-store",
  });
  const raw = await response.text();
  if (!response.ok) {
    console.error("Support database request failed:", response.status, raw.slice(0, 500));
    throw new Error("SUPPORT_DATABASE_ERROR");
  }
  return (raw ? JSON.parse(raw) : null) as T;
}

export type StaffAccess = {
  discord_user_id: string;
  username: string | null;
  display_name: string | null;
  staff_role: "owner" | "admin" | "moderator";
  active: boolean;
  protected: boolean;
};

export async function getSupportStaff(identity: SessionIdentity): Promise<StaffAccess | null> {
  if (!/^\d{17,20}$/.test(identity.id || "")) return null;

  if (identity.id === SUPPORT_OWNER_ID) {
    const rows = await supportDb<StaffAccess[]>("support_staff?on_conflict=discord_user_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=representation",
      body: [{
        discord_user_id: SUPPORT_OWNER_ID,
        username: identity.username || "yumiimc_official",
        display_name: identity.global_name || "Yumii",
        staff_role: "owner",
        active: true,
        protected: true,
        source: "bootstrap",
      }],
    });
    return rows?.[0] ?? {
      discord_user_id: SUPPORT_OWNER_ID,
      username: identity.username || "yumiimc_official",
      display_name: identity.global_name || "Yumii",
      staff_role: "owner",
      active: true,
      protected: true,
    };
  }

  const botToken = process.env.DISCORD_TOKEN;
  if (botToken) {
    const memberResponse = await fetch(
      `https://discord.com/api/v10/guilds/${SUPPORT_GUILD_ID}/members/${identity.id}`,
      { headers: { Authorization: `Bot ${botToken}` }, cache: "no-store" },
    );

    if (memberResponse.ok) {
      const member = await memberResponse.json() as { roles?: string[] };
      const roleIds = Array.isArray(member.roles) ? member.roles.filter(id => /^\d{17,20}$/.test(id)) : [];
      if (roleIds.length) {
        const roleFilter = roleIds.map(id => `"${id}"`).join(",");
        const mapped = await supportDb<Array<{ discord_role_id: string; role_key: StaffAccess["staff_role"]; display_name: string }>>(
          `support_team_roles?select=discord_role_id,role_key,display_name&discord_role_id=in.(${roleFilter})`,
        );
        const rank: Record<string, number> = { owner: 3, admin: 2, moderator: 1 };
        const best = mapped.sort((a, b) => rank[b.role_key] - rank[a.role_key])[0];
        if (best) {
          const rows = await supportDb<StaffAccess[]>("support_staff?on_conflict=discord_user_id", {
            method: "POST",
            prefer: "resolution=merge-duplicates,return=representation",
            body: [{
              discord_user_id: identity.id,
              username: identity.username || null,
              display_name: identity.global_name || identity.username || null,
              staff_role: best.role_key,
              active: true,
              protected: false,
              source: "discord_role",
              last_role_sync_at: new Date().toISOString(),
            }],
          });
          return rows?.[0] ?? null;
        }
      }
    } else if (memberResponse.status !== 404) {
      throw new Error("DISCORD_ROLE_SYNC_FAILED");
    }
  }

  const existing = await supportDb<StaffAccess[]>(
    `support_staff?select=discord_user_id,username,display_name,staff_role,active,protected,source&discord_user_id=eq.${identity.id}&limit=1`,
  );
  const row = existing?.[0] as (StaffAccess & { source?: string }) | undefined;
  if (row?.active && row.source === "manual") return row;
  if (row?.active && row.source === "discord_role") {
    await supportDb("support_staff?discord_user_id=eq." + identity.id, {
      method: "PATCH",
      prefer: "return=minimal",
      body: { active: false, last_role_sync_at: new Date().toISOString() },
    });
  }
  return null;
}

export function displayName(identity: SessionIdentity) {
  return identity.global_name || identity.username || "Discord-Nutzer";
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
