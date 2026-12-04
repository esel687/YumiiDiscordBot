import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { flushSupportNotifications, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const expected = process.env.MOONBOT_API_SECRET || "";
  const provided = request.headers.get("x-moonbot-secret") || "";
  if (!expected || !provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json() as { discordUserId?: string; content?: string };
    const userId = body.discordUserId || "";
    const content = typeof body.content === "string" ? body.content.trim().slice(0, 12000) : "";
    if (!/^\d{17,20}$/.test(userId) || !content) {
      return NextResponse.json({ error: "Ungültige DM-Nachricht." }, { status: 400 });
    }

    const staffRows = await supportDb<Array<{ discord_user_id: string; staff_role: string; active: boolean }>>(
      `support_staff?select=discord_user_id,staff_role,active&discord_user_id=eq.${userId}&active=eq.true&limit=1`,
    );
    const staff = staffRows[0] || null;
    const staffReply = content.match(/^\/reply\s+#?(\d{1,12})\s+([\s\S]+)$/i);

    if (staff && staffReply) {
      const ticketRows = await supportDb<Array<{ id: string; ticket_number: number; requester_discord_id: string; status: string }>>(
        `support_tickets?select=id,ticket_number,requester_discord_id,status&ticket_number=eq.${Number(staffReply[1])}&limit=1`,
      );
      const ticket = ticketRows[0];
      if (!ticket) return NextResponse.json({ ok: false, reply: "Dieses Ticket wurde nicht gefunden." }, { status: 404 });
      if (["closed","resolved"].includes(ticket.status)) return NextResponse.json({ ok: false, reply: "Dieses Ticket ist bereits geschlossen." }, { status: 409 });
      const message = staffReply[2].trim();
      await supportDb("support_messages", {
        method: "POST", prefer: "return=minimal",
        body: [{ ticket_id: ticket.id, author_discord_id: userId, author_name: "LunovaBot Support-Team", author_type: "staff", body: message, visibility: "public" }],
      });
      const now = new Date().toISOString();
      await supportDb(`support_tickets?id=eq.${ticket.id}`, {
        method: "PATCH", prefer: "return=minimal",
        body: { status: "waiting_user", updated_at: now, last_message_at: now },
      });
      await supportDb("support_audit_logs", {
        method: "POST", prefer: "return=minimal",
        body: [{ ticket_id: ticket.id, actor_discord_id: userId, action: "message.discord_staff_reply", details: { source: "discord_dm" } }],
      });
      await supportDb("support_notification_queue", {
        method: "POST", prefer: "return=minimal",
        body: [{ event_type: "ticket.reply", ticket_id: ticket.id, recipient_discord_id: ticket.requester_discord_id, payload: { ticketNumber: ticket.ticket_number } }],
      });
      await flushSupportNotifications(ticket.id).catch(error => console.error("Support DM dispatch failed:", error));
      return NextResponse.json({ ok: true, reply: `Antwort wurde in Ticket #${ticket.ticket_number} gespeichert.` });
    }

    if (staff) {
      return NextResponse.json({ ok: false, reply: "Für eine Team-Antwort nutze: /reply #1234 Deine Nachricht" }, { status: 400 });
    }

    const tickets = await supportDb<Array<{ id: string; ticket_number: number; status: string }>>(
      `support_tickets?select=id,ticket_number,status&requester_discord_id=eq.${userId}&status=in.(open,in_progress,waiting_user,waiting_team)&order=updated_at.desc&limit=1`,
    );
    const ticket = tickets[0];
    if (!ticket) return NextResponse.json({ ok: false, reply: "Du hast kein offenes Support-Ticket. Erstelle zuerst eine Anfrage auf https://moonbot-dashboard.vercel.app/bug-report" }, { status: 404 });
    await supportDb("support_messages", {
      method: "POST", prefer: "return=minimal",
      body: [{ ticket_id: ticket.id, author_discord_id: userId, author_name: "Discord-Nutzer", author_type: "requester", body: content, visibility: "public" }],
    });
    const now = new Date().toISOString();
    await supportDb(`support_tickets?id=eq.${ticket.id}`, {
      method: "PATCH", prefer: "return=minimal",
      body: { status: "waiting_team", updated_at: now, last_message_at: now },
    });
    await supportDb("support_audit_logs", {
      method: "POST", prefer: "return=minimal",
      body: [{ ticket_id: ticket.id, actor_discord_id: userId, action: "message.discord_user_reply", details: { source: "discord_dm" } }],
    });
    const recipients = await supportDb<Array<{ discord_user_id: string }>>("support_staff?select=discord_user_id&active=eq.true");
    if (recipients.length) {
      await supportDb("support_notification_queue", {
        method: "POST", prefer: "return=minimal",
        body: recipients.map(item => ({ event_type: "ticket.customer_reply", ticket_id: ticket.id, recipient_discord_id: item.discord_user_id, payload: { ticketNumber: ticket.ticket_number } })),
      });
    }
    await flushSupportNotifications(ticket.id).catch(error => console.error("Support DM dispatch failed:", error));
    return NextResponse.json({ ok: true, reply: `Deine Nachricht wurde zu Ticket #${ticket.ticket_number} hinzugefügt.` });
  } catch (error) {
    console.error("Discord support DM webhook failed:", error);
    return NextResponse.json({ error: "Support-Nachricht konnte nicht verarbeitet werden." }, { status: 503 });
  }
}
