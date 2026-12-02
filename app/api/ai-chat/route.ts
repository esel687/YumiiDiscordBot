import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await readSession();
  const guildId = request.nextUrl.searchParams.get("guildId");
  const guilds = Array.isArray(session?.guilds) ? session.guilds : [];
  const guild = guilds.find((item: any) => item.id === guildId);
  if (!session || !guildId || !/^\d{17,20}$/.test(guildId) || guild?.owner !== true) {
    return NextResponse.json({ error: "Du musst Serverbesitzer sein, um Lunova AI zu verwenden." }, { status: 403 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Der KI-Dienst ist noch nicht eingerichtet. Hinterlege OPENAI_API_KEY in den Vercel-Umgebungsvariablen." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (!messages.length || messages.length > 12) {
      return NextResponse.json({ error: "Sende zwischen 1 und 12 Nachrichten." }, { status: 400 });
    }
    const safeMessages = messages.map((message: any) => ({
      role: message?.role === "assistant" ? "assistant" : "user",
      content: typeof message?.content === "string" ? message.content.slice(0, 4000) : ""
    })).filter((message: any) => message.content.trim());
    if (!safeMessages.length || safeMessages.some((message: any) => !message.content)) {
      return NextResponse.json({ error: "Die Nachricht ist leer oder ungültig." }, { status: 400 });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: "Du bist Lunova AI, der hilfreiche deutschsprachige Assistent im LunovaBot Discord-Dashboard. Antworte freundlich, klar und sachlich. Hilf bei Discord-Serververwaltung, Bot-Modulen, Moderation und allgemeinen Fragen. Behaupte niemals, Servereinstellungen direkt geändert oder Discord-Aktionen ausgeführt zu haben. Gib keine Geheimnisse oder Zugangsdaten preis." },
          ...safeMessages
        ],
        temperature: 0.6,
        max_tokens: 900
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30000)
    });
    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data?.error?.message || "Der KI-Dienst konnte gerade nicht antworten." }, { status: response.status === 429 ? 429 : 502 });
    }
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json({ error: "Die KI hat keine Antwort zurückgegeben." }, { status: 502 });
    }
    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Die Anfrage ist fehlgeschlagen. Bitte versuche es erneut." }, { status: 502 });
  }
}
