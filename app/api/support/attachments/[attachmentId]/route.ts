import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { createSupportAttachmentSignedUrl, getSupportStaff, jsonError, supportDb } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ attachmentId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const session = await readSession();
  if (!session?.id) return jsonError("Bitte melde dich an.", 401);
  const { attachmentId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attachmentId)) return jsonError("Datei nicht gefunden.", 404);
  try {
    const staff = await getSupportStaff(session);
    const rows = await supportDb<Array<{ id:string; ticket_id:string; uploaded_by:string; storage_path:string; file_name:string }>>(
      `support_attachments?select=id,ticket_id,uploaded_by,storage_path,file_name&id=eq.${attachmentId}&limit=1`,
    );
    const attachment = rows[0];
    if (!attachment) return jsonError("Datei nicht gefunden.", 404);
    const tickets = await supportDb<Array<{ requester_discord_id:string }>>(
      `support_tickets?select=requester_discord_id&id=eq.${attachment.ticket_id}&limit=1`,
    );
    if (!staff && tickets[0]?.requester_discord_id !== session.id) return jsonError("Datei nicht gefunden.", 404);
    const signedUrl = await createSupportAttachmentSignedUrl(attachment.storage_path);
    if (!signedUrl) return jsonError("Datei ist nicht verfügbar.", 404);
    return NextResponse.json({ url: signedUrl, fileName: attachment.file_name }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Support attachment download failed:", error);
    return jsonError("Datei konnte nicht geöffnet werden.", 503);
  }
}
