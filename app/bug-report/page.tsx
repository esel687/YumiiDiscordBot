"use client";

import { FormEvent, useState } from "react";
import { Bug, CheckCircle2, LoaderCircle, LockKeyhole, Send } from "lucide-react";

export default function BugReportPage() {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("bug");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ticketNumber, setTicketNumber] = useState<number | null>(null);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useState(() => {
    fetch("/api/auth/me", { cache: "no-store" }).then(r => r.json()).then(data => setLoggedIn(Boolean(data.user?.id))).catch(() => setLoggedIn(false));
    return undefined;
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, description, category }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Die Anfrage konnte nicht gesendet werden.");
      setTicketNumber(data.ticket.ticket_number);
      setSubject("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ein Fehler ist aufgetreten.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="supportShell">
    <section className="supportHero">
      <div className="eyebrow"><Bug size={14}/> LUNOVABOT SUPPORT</div>
      <h1>Fehler gefunden?</h1>
      <p>Hilf uns, LunovaBot besser zu machen. Beschreibe den Fehler möglichst genau – unser Team kümmert sich darum.</p>
    </section>
    <section className="supportFormCard">
      {ticketNumber ? <div className="supportSuccess"><CheckCircle2 size={32}/><h2>Bug-Report eingegangen!</h2><p>Deine Ticketnummer lautet <strong>#{ticketNumber}</strong>. Du kannst den Status im Support-Bereich verfolgen.</p><a className="supportPrimaryButton" href="/support">Zum Support</a></div> :
      loggedIn === false ? <div className="supportLogin"><LockKeyhole size={28}/><h2>Discord-Anmeldung erforderlich</h2><p>Du kannst den Bug-Report ansehen, zum Absenden musst du dich mit deinem Discord-Konto anmelden.</p><a className="supportPrimaryButton" href="/api/auth/discord">Mit Discord anmelden</a></div> :
      <form onSubmit={submit}>
        <label htmlFor="support-subject">Betreff</label>
        <input id="support-subject" value={subject} onChange={e=>setSubject(e.target.value)} minLength={4} maxLength={140} required placeholder="Was funktioniert nicht?" />
        <label htmlFor="support-category">Kategorie</label>
        <select id="support-category" value={category} onChange={e=>setCategory(e.target.value)}>
          <option value="bug">Fehler / Bug</option><option value="general">Allgemeine Frage</option><option value="account">Konto / Anmeldung</option><option value="billing">Zahlung / Pro</option><option value="other">Sonstiges</option>
        </select>
        <label htmlFor="support-description">Beschreibung</label>
        <textarea id="support-description" value={description} onChange={e=>setDescription(e.target.value)} minLength={10} maxLength={12000} required rows={7} placeholder="Was ist passiert? Was hast du erwartet? Welche Schritte führen zu dem Problem?" />
        <p className="supportHint">Bitte keine Passwörter, Tokens oder privaten Zugangsdaten senden.</p>
        {error && <p className="supportError" role="alert">{error}</p>}
        <button className="supportPrimaryButton" type="submit" disabled={loading || loggedIn === null}>{loading ? <><LoaderCircle size={16}/> Wird gesendet …</> : <><Send size={16}/> Bug-Report senden</>}</button>
      </form>}
    </section>
  </main>;
}
