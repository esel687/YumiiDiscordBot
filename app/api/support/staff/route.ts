import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getSupportStaff, jsonError, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  try {
    const staff = await getSupportStaff(session);
    if (!staff) return jsonError("Kein Zugriff auf den Team-Bereich.", 403);
    const members = await supportDb(
      "support_staff?select=discord_user_id,username,display_name,staff_role,active,protected,last_role_sync_at&order=staff_role.asc,display_name.asc",
    );
    return NextResponse.json({ staff, members }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Support staff list failed:", error);
    return jsonError("Teamdaten konnten nicht geladen werden.", 503);
  }
}
