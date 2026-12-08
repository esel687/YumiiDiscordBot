import { readSession } from "@/lib/session";

// Re-check Discord permissions against the live guild/member data on every request.
export async function hasLiveDashboardAccess(guildId: string) {
  const session = await readSession();
  if (!session || !/^\d{17,20}$/.test(guildId)) return false;
  const token = process.env.DISCORD_TOKEN;
  if (!token) return false;
  const headers = { Authorization: `Bot ${token}` };
  try {
    const guildResponse = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, { headers, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!guildResponse.ok) return false;
    const guild = await guildResponse.json() as { owner_id: string };
    if (guild.owner_id === session.id) return true;
    const memberResponse = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${session.id}`, { headers, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!memberResponse.ok) return false;
    const member = await memberResponse.json() as { roles: string[] };
    const rolesResponse = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!rolesResponse.ok) return false;
    const roles = await rolesResponse.json() as Array<{ id: string; permissions: string }>;
    return [guildId, ...member.roles].some(roleId => {
      const role = roles.find(item => item.id === roleId);
      return role ? (BigInt(role.permissions) & 0x8n) === 0x8n : false;
    });
  } catch {
    return false;
  }
}
