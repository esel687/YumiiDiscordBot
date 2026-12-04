import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { flushSupportNotifications, getSupportStaff, isUuid, jsonError, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ ticketId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  const { ticketId } = await context.params;
  if (!isUuid(ticketId)) return jsonError("Ticket nicht gefunden.", 404);

  try {
    const staff = await getSupportStaff(session);
    const tickets = await supportDb<Array<Record<string, any>>>(
      `support_tickets?select=*&id=eq.${ticketId}&limit=1`,
    );
    const ticket = tickets[0];
    if (!ticket || (!staff && ticket.requester_discord_id !== session.id)) return jsonError("Ticket nicht gefunden.", 404);

    const visibility = staff ? "" : "&visibility=eq.public";
    const messages = await supportDb(
      `support_messages?select=id,author_discord_id,author_name,author_type,body,visibility,created_at&ticket_id=eq.${ticketId}${visibility}&order=created_at.asc`,
    );
    const attachments = await supportDb(
      `support_attachments?select=id,file_name,mime_type,file_size,created_at&ticket_id=eq.${ticketId}&order=created_at.asc`,
    );
    return NextResponse.json({ ticket, messages, attachments, isStaff: Boolean(staff), staffRole: staff?.staff_role ?? null }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Support ticket detail failed:", error);
    return jsonError("Ticket konnte nicht geladen werden.", 503);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  const { ticketId } = await context.params;
  if (!isUuid(ticketId)) return jsonError("Ticket nicht gefunden.", 404);
  try {
    const staff = await getSupportStaff(session);
    if (!staff) return jsonError("Keine Berechtigung.", 403);
    const body = await request.json() as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    if (["open","in_progress","waiting_user","waiting_team","resolved","closed"].includes(String(body.status))) {
      patch.status = body.status;
      patch.resolved_at = body.status === "resolved" ? new Date().toISOString() : null;
      patch.closed_at = body.status === "closed" ? new Date().toISOString() : null;
    }
    if (staff.staff_role !== "moderator" && ["low","normal","high","urgent"].includes(String(body.priority))) patch.priority = body.priority;
    if (body.assigned_to === null || body.assigned_to === "") patch.assigned_to = null;
    else if (typeof body.assigned_to === "string" && /^\d{17,20}$/.test(body.assigned_to)) {
      const targetStaff = await supportDb<Array<{ discord_user_id: string }>>(`support_staff?select=discord_user_id&discord_user_id=eq.${body.assigned_to}&active=eq.true&limit=1`);
      if (!targetStaff.length) return jsonError("Dieses Teammitglied ist nicht aktiv.", 400);
      patch.assigned_to = body.assigned_to;
    }
    if (!Object.keys(patch).length) return jsonError("Keine gültige Änderung angegeben.", 400);
    patch.updated_at = new Date().toISOString();

    const existing = await supportDb<Array<{ id: string }>>(`support_tickets?select=id&id=eq.${ticketId}&limit=1`);
    if (!existing.length) return jsonError("Ticket nicht gefunden.", 404);
    const updated = await supportDb(`support_tickets?id=eq.${ticketId}&select=*`, {
      method: "PATCH", prefer: "return=representation", body: patch,
    });
    await supportDb("support_audit_logs", {
      method: "POST", prefer: "return=minimal",
      body: [{ ticket_id: ticketId, actor_discord_id: session.id, action: "ticket.updated", details: patch }],
    });
    return NextResponse.json({ ticket: Array.isArray(updated) ? updated[0] : null });
  } catch (error) {
    console.error("Support ticket update failed:", error);
    return jsonError("Änderung konnte nicht gespeichert werden.", 503);
  }
}

export async function POST(request: NextRequest, context: Context) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  const { ticketId } = await context.params;
  if (!isUuid(ticketId)) return jsonError("Ticket nicht gefunden.", 404);
  try {
    const staff = await getSupportStaff(session);
    const tickets = await supportDb<Array<Record<string, any>>>(`support_tickets?select=*&id=eq.${ticketId}&limit=1`);
    const ticket = tickets[0];
    if (!ticket || (!staff && ticket.requester_discord_id !== session.id)) return jsonError("Ticket nicht gefunden.", 404);
    const body = await request.json() as Record<string, unknown>;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 12000) : "";
    const internal = staff ? body.internal === true : false;
    if (!message) return jsonError("Die Nachricht darf nicht leer sein.", 400);
    if (!staff && ["closed","resolved"].includes(ticket.status)) return jsonError("Dieses Ticket ist geschlossen. Erstelle bitte eine neue Anfrage.", 409);

    const inserted = await supportDb<Array<{ id: string }>>("support_messages?select=id", {
      method: "POST", prefer: "return=representation",
      body: [{
        ticket_id: ticketId,
        author_discord_id: session.id,
        author_name: session.global_name || session.username || "Discord-Nutzer",
        author_type: staff ? "staff" : "requester",
        body: message,
        visibility: internal ? "internal" : "public",
      }],
    });
    const messageId = inserted[0]?.id;
    const now = new Date().toISOString();
    await supportDb(`support_tickets?id=eq.${ticketId}`, {
      method: "PATCH", prefer: "return=minimal",
      body: { last_message_at: now, updated_at: now, ...(!internal ? { status: staff ? "waiting_user" : "waiting_team" } : {}) },
    });
    await supportDb("support_audit_logs", {
      method: "POST", prefer: "return=minimal",
      body: [{ ticket_id: ticketId, actor_discord_id: session.id, action: internal ? "message.internal" : "message.public", details: { message_id: messageId } }],
    });

    const recipients = internal ? [] : staff
      ? [ticket.requester_discord_id]
      : (await supportDb<Array<{ discord_user_id: string }>>("support_staff?select=discord_user_id&active=eq.true")).map(member => member.discord_user_id);
    if (recipients.length) {
      await supportDb("support_notification_queue", {
        method: "POST", prefer: "return=minimal",
        body: recipients.map(recipient => ({
          event_type: staff ? "ticket.reply" : "ticket.customer_reply",
          ticket_id: ticketId,
          recipient_discord_id: recipient,
          payload: { ticketNumber: ticket.ticket_number, internal: false },
        })),
      });
    }
    await flushSupportNotifications(ticketId).catch(error => console.error("Support DM dispatch failed:", error));
    return NextResponse.json({ ok: true, messageId });
  } catch (error) {
    console.error("Support message create failed:", error);
    return jsonError("Nachricht konnte nicht gesendet werden.", 503);
  }
}
