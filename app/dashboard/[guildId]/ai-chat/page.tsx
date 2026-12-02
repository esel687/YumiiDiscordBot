"use client";

import { FormEvent, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Bot, Send, Sparkles, Plus, Trash2, LoaderCircle, MessageSquare, ShieldCheck } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

const suggestions = [
  "Wie kann ich meinen Discord-Server besser moderieren?",
  "Erkläre mir die LunovaBot-Module.",
  "Schreibe eine Willkommensnachricht für meinen Server."
];

export default function AiChatPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const canSend = input.trim().length > 0 && !loading;

  const prompt = async (text: string) => {
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai-chat?guildId=" + encodeURIComponent(guildId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Die KI konnte nicht antworten.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e: any) {
      setError(e.message || "Es ist ein Fehler aufgetreten.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSend) prompt(input.trim());
  };

  const clear = () => { setMessages([]); setError(""); };

  return (
    <main className="dashboardShell ticket-page ai-chat-page">
      <div className="ticket-topline">
        <a className="ticket-back" href={"/dashboard/" + guildId}><ArrowLeft size={16}/> Zur Serververwaltung</a>
        <span className="ai-chat-secure"><ShieldCheck size={14}/> Privater Server-Chat</span>
      </div>
      <header className="ai-chat-header">
        <span className="ai-chat-icon"><Sparkles size={24}/></span>
        <div><div className="eyebrow">LUNOVABOT KI-MODUL</div><h1>Lunova AI Chat</h1><p>Dein KI-Assistent für Discord, Community und mehr.</p></div>
        {messages.length > 0 && <button className="ai-chat-clear" onClick={clear}><Trash2 size={15}/> Chat leeren</button>}
      </header>

      <section className="ai-chat-panel">
        <div className="ai-chat-messages" aria-live="polite">
          {messages.length === 0 ? (
            <div className="ai-chat-empty">
              <span className="ai-chat-empty-icon"><Bot size={30}/></span>
              <h2>Was möchtest du wissen?</h2>
              <p>Frag Lunova AI alles rund um Discord, Moderation oder deine Community.</p>
              <div className="ai-chat-suggestions">
                {suggestions.map((item) => <button key={item} onClick={() => prompt(item)} disabled={loading}><MessageSquare size={15}/>{item}</button>)}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <article className={"ai-chat-message " + message.role} key={index}>
              <span className="ai-chat-avatar">{message.role === "assistant" ? <Sparkles size={16}/> : "Du"}</span>
              <div className="ai-chat-bubble"><strong>{message.role === "assistant" ? "Lunova AI" : "Du"}</strong><p>{message.content}</p></div>
            </article>
          ))}
          {loading && <article className="ai-chat-message assistant"><span className="ai-chat-avatar"><Sparkles size={16}/></span><div className="ai-chat-bubble"><strong>Lunova AI</strong><p className="ai-chat-thinking"><LoaderCircle size={15}/> Denkt nach …</p></div></article>}
        </div>
        {error && <div className="ai-chat-error" role="alert">{error}</div>}
        <form className="ai-chat-composer" onSubmit={submit}>
          <textarea value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) prompt(input.trim()); } }} placeholder="Schreibe eine Nachricht an Lunova AI …" rows={2} maxLength={4000} disabled={loading}/>
          <button type="submit" disabled={!canSend} aria-label="Nachricht senden">{loading ? <LoaderCircle size={18} className="ai-chat-spin"/> : <Send size={18}/>}</button>
        </form>
        <p className="ai-chat-footnote">KI-Antworten können Fehler enthalten. Teile keine Passwörter oder privaten Zugangsdaten.</p>
      </section>
    </main>
  );
}
