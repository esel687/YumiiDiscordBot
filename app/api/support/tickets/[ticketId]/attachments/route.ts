import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readSession } from "@/lib/session";
import { getSupportStaff, isUuid, jsonError, supportDb, uploadSupportAttachment } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ ticketId: string }> };
const allowedTypes = new Set(["image/png","image/jpeg","image/webp","application/pdf","text/plain"]);

export async function POST(request: NextRequest, context: Context) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  const { ticketId } = await context.params;
  if (!isUuid(ticketId)) return jsonError("Ticket nicht gefunden.", 404);
  try {
    const staff = await getSupportStaff(session);
    const tickets = await supportDb<Array<{ id:string; requester_discord_id:string; status:string }>>(
      `support_tickets?select=id,requester_discord_id,status&id=eq.${ticketId}&limit=1`,
    );
    const ticket = tickets[0];
    if (!ticket || (!staff && ticket.requester_discord_id !== session.id)) return jsonError("Ticket nicht gefunden.", 404);\n    if (["closed","resolved"].includes(ticket.status)) return jsonError("An geschlossene Tickets können keine Dateien angehängt werden.", 409);

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("Bitte wähle eine Datei aus.", 400);
    if (!allowedTypes.has(file.type)) return jsonError("Erlaubt sind PNG, JPG, WEBP, PDF und TXT.", 415);
    if (file.size < 1 || file.size > 10 * 1024 * 1024) return jsonError("Dateien dürfen maximal 10 MB groß sein.", 413);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "attachment";
    const storagePath = `${ticketId}/${randomUUID()}-${safeName}`;
    await uploadSupportAttachment(storagePath, file.type, await file.arrayBuffer());
    const rows = await supportDb<Array<{ id:string; file_name:string; mime_type:string; file_size:number; created_at:string }>>(
      "support_attachments?select=id,file_name,mime_type,file_size,created_at",
      {
        method: "POST",
        prefer: "return=representation",
        body: [{
          ticket_id: ticketId,
          uploaded_by: session.id,
          storage_path: storagePath,
          file_name: safeName,
          mime_type: file.type,
          file_size: file.size,
        }],
      },
    );
    const now = new Date().toISOString();\n    await supportDb(`support_tickets?id=eq.${ticketId}`, { method: "PATCH", prefer: "return=minimal", body: { updated_at: now, last_message_at: now } });\n    await supportDb("support_audit_logs", {
      method: "POST", prefer: "return=minimal",
      body: [{ ticket_id: ticketId, actor_discord_id: session.id, action: "attachment.uploaded", details: { file_name: safeName, file_size: file.size } }],
    });
    return NextResponse.json({ attachment: rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support attachment upload failed:", error);
    return jsonError("Datei konnte nicht hochgeladen werden.", 503);
  }
}
