import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { displayName, flushSupportNotifications, getSupportStaff, jsonError, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich mit Discord an.", 401);
  try {
    const staff = await getSupportStaff(session);
    const filter = staff
      ? "support_tickets?select=*&order=updated_at.desc&limit=150"
      : `support_tickets?select=*&requester_discord_id=eq.${session.id}&order=updated_at.desc&limit=50`;
    const tickets = await supportDb(filter);
    return NextResponse.json({ tickets, isStaff: Boolean(staff), staffRole: staff?.staff_role ?? null }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Support ticket list failed:", error);
    return jsonError("Der Support ist gerade nicht erreichbar.", 503);
  }
}

export async function POST(request: NextRequest) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich mit Discord an.", 401);
  try {
    const body = await request.json() as Record<string, unknown>;
    const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 140) : "";
    const description = typeof body.description === "string" ? body.description.trim().slice(0, 12000) : "";
    const category = ["general", "bug", "account", "billing", "appeal", "other"].includes(String(body.category)) ? String(body.category) : "general";
    if (subject.length < 4 || description.length < 10) {
      return jsonError("Bitte gib einen Betreff (mindestens 4 Zeichen) und eine Beschreibung (mindestens 10 Zeichen) ein.", 400);
    }

    const recent = await supportDb<Array<{ id: string }>>(
      `support_tickets?select=id&requester_discord_id=eq.${session.id}&created_at=gte.${encodeURIComponent(new Date(Date.now() - 60 * 60 * 1000).toISOString())}`,
    );
    if (recent.length >= 5) return jsonError("Du hast in der letzten Stunde bereits fünf Support-Anfragen erstellt. Bitte warte etwas.", 429);

    const created = await supportDb<Array<{ id: string; ticket_number: number }>>("support_tickets?select=id,ticket_number", {
      method: "POST",
      prefer: "return=representation",
      body: [{
        requester_discord_id: session.id,
        requester_username: displayName(session),
        subject,
        description,
        category,
        source: "website",
      }],
    });
    const ticket = created[0];
    if (!ticket?.id) throw new Error("SUPPORT_TICKET_CREATE_FAILED");

    await supportDb("support_messages", {
      method: "POST",
      prefer: "return=minimal",
      body: [{
        ticket_id: ticket.id,
        author_discord_id: session.id,
        author_name: displayName(session),
        author_type: "requester",
        body: description,
        visibility: "public",
        idempotency_key: `web-open-${ticket.id}`,
      }],
    });
    await supportDb("support_audit_logs", {
      method: "POST",
      prefer: "return=minimal",
      body: [{ ticket_id: ticket.id, actor_discord_id: session.id, action: "ticket.created", details: { category, source: "website" } }],
    });

    const staff = await supportDb<Array<{ discord_user_id: string }>>(
      "support_staff?select=discord_user_id&active=eq.true",
    );
    if (staff.length) {
      await supportDb("support_notification_queue", {
        method: "POST",
        prefer: "return=minimal",
        body: staff.map(member => ({
          event_type: "ticket.created",
          ticket_id: ticket.id,
          recipient_discord_id: member.discord_user_id,
          payload: { ticketNumber: ticket.ticket_number, subject, requester: displayName(session) },
        })),
      });
    }

    await flushSupportNotifications(ticket.id).catch(error => console.error("Support DM dispatch failed:", error));\n    return NextResponse.json({ ok: true, ticket }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support ticket creation failed:", error);
    const message = error instanceof Error && error.message === "SUPPORT_DATABASE_NOT_CONFIGURED"
      ? "Die Support-Datenbank ist noch nicht mit der Webseite verbunden."
      : "Deine Anfrage konnte nicht gespeichert werden. Bitte versuche es später erneut.";
    return jsonError(message, 503);
  }
}
