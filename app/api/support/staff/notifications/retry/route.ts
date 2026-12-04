import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getSupportStaff, jsonError, retryPendingSupportNotifications } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  try {
    const staff = await getSupportStaff(session);
    if (!staff || staff.staff_role !== "owner") return jsonError("Nur der Owner darf fehlgeschlagene DMs erneut versuchen.", 403);
    const processed = await retryPendingSupportNotifications();
    return NextResponse.json({ ok: true, processed, message: `${processed} Ticket(s) auf ausstehende Discord-DMs geprüft.` });
  } catch (error) {
    console.error("Support notification retry failed:", error);
    return jsonError("Die Benachrichtigungen konnten nicht erneut verarbeitet werden.", 503);
  }
}
