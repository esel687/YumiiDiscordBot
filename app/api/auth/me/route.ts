import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
export async function GET() {
 const session = await readSession();
 if (!session) return NextResponse.json({ user: null });
 const { id, username, global_name, avatar } = session;
 return NextResponse.json({ user: { id, username, global_name, avatar } }, {
  headers: { "Cache-Control": "private, no-store, max-age=0" }
 });
}