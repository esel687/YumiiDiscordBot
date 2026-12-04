import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { SUPPORT_GUILD_ID, SUPPORT_OWNER_ID, getSupportStaff, jsonError, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  try {
    const caller = await getSupportStaff(session);
    if (!caller || caller.staff_role !== "owner") return jsonError("Nur der Owner darf die Teamrollen synchronisieren.", 403);
    const token = process.env.DISCORD_TOKEN;
    if (!token) return jsonError("DISCORD_TOKEN ist nicht konfiguriert.", 503);

    const mappings = await supportDb<Array<{ discord_role_id: string; role_key: "owner"|"admin"|"moderator" }>>(
      "support_team_roles?select=discord_role_id,role_key",
    );
    const roleIds = new Set(mappings.map(item => item.discord_role_id));
    const rank = { moderator: 1, admin: 2, owner: 3 } as const;
    const seen = new Set<string>();
    let after = "0";
    let pages = 0;
    let synced = 0;
    let complete = false;

    while (pages < 25) {
      const url = new URL(`https://discord.com/api/v10/guilds/${SUPPORT_GUILD_ID}/members`);
      url.searchParams.set("limit", "1000");
      if (after !== "0") url.searchParams.set("after", after);
      const response = await fetch(url, { headers: { Authorization: `Bot ${token}` }, cache: "no-store" });
      if (!response.ok) {
        return jsonError(response.status === 403 || response.status === 401
          ? "Discord verweigert den Mitgliederabruf. Aktiviere im Discord Developer Portal den privilegierten Server Members Intent für den Bot."
          : `Discord-Mitglieder konnten nicht geladen werden (HTTP ${response.status}).`, 502);
      }
      const members = await response.json() as Array<{ user: { id: string; username: string; global_name?: string|null }; roles: string[] }>;
      pages += 1;
      for (const member of members) {
        const id = member.user?.id;
        if (!id || !/^\d{17,20}$/.test(id)) continue;
        const matching = mappings.filter(mapping => roleIds.has(mapping.discord_role_id) && member.roles?.includes(mapping.discord_role_id));
        if (!matching.length && id !== SUPPORT_OWNER_ID) continue;
        seen.add(id);
        const best = matching.sort((a,b)=>rank[b.role_key]-rank[a.role_key])[0];
        const role = id === SUPPORT_OWNER_ID ? "owner" : (best?.role_key || "moderator");
        await supportDb("support_staff?on_conflict=discord_user_id", {
          method: "POST",
          prefer: "resolution=merge-duplicates,return=minimal",
          body: [{
            discord_user_id: id,
            username: member.user.username || null,
            display_name: member.user.global_name || member.user.username || null,
            staff_role: role,
            active: true,
            protected: id === SUPPORT_OWNER_ID,
            source: id === SUPPORT_OWNER_ID ? "bootstrap" : "discord_role",
            last_role_sync_at: new Date().toISOString(),
          }],
        });
        synced += 1;
      }
      if (members.length < 1000) { complete = true; break; }
      after = members[members.length - 1]?.user?.id || after;
    }

    if (complete) {
      const oldMembers = await supportDb<Array<{ discord_user_id: string; protected: boolean }>>(
        "support_staff?select=discord_user_id,protected&source=eq.discord_role&active=eq.true",
      );
      for (const member of oldMembers) {
        if (!seen.has(member.discord_user_id) && !member.protected) {
          await supportDb(`support_staff?discord_user_id=eq.${member.discord_user_id}`, {
            method: "PATCH", prefer: "return=minimal",
            body: { active: false, last_role_sync_at: new Date().toISOString() },
          });
        }
      }
    }
    await supportDb("support_audit_logs", {
      method: "POST", prefer: "return=minimal",
      body: [{ actor_discord_id: session.id, action: "staff.roles_synced", details: { synced, pages, complete } }],
    });
    return NextResponse.json({ ok: true, synced, pages, complete, message: complete ? `${synced} Teammitglieder synchronisiert.` : `${synced} Teammitglieder teilweise synchronisiert. Bitte erneut ausführen, um fortzufahren.` });
  } catch (error) {
    console.error("Support staff sync failed:", error);
    return jsonError("Die Teamrollen konnten nicht synchronisiert werden.", 503);
  }
}
