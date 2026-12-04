"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LifeBuoy, LoaderCircle, Plus, Ticket } from "lucide-react";

type SupportTicket = { id: string; ticket_number: number; subject: string; category: string; status: string; priority: string; updated_at: string };

const statusLabels: Record<string,string> = { open:"Offen", in_progress:"In Bearbeitung", waiting_user:"Wartet auf dich", waiting_team:"Wartet auf Team", resolved:"Gelöst", closed:"Geschlossen" };

export default function SupportPage() {
  const [tickets,setTickets] = useState<SupportTicket[]>([]);\n  const [isStaff,setIsStaff] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(()=>{ fetch("/api/support/tickets",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Support konnte nicht geladen werden.");setTickets(d.tickets||[]);setIsStaff(Boolean(d.isStaff));}).catch(e=>setError(e.message)).finally(()=>setLoading(false)); },[]);
  return <main className="supportShell">
    <section className="supportHero"><div className="eyebrow"><LifeBuoy size={14}/> SUPPORT CENTER</div><h1>Deine Support-Anfragen</h1><p>Alle deine Anfragen an das LunovaBot-Team an einem Ort.</p><div className="supportHeroActions"><a className="supportPrimaryButton" href="/bug-report"><Plus size={16}/> Neue Anfrage erstellen</a>{isStaff&&<a className="supportSecondaryButton" href="/support/team">Team-Bereich</a>}</div></section>
    <section className="supportTicketList">
      {loading ? <p className="supportLoading"><LoaderCircle size={18}/> Tickets werden geladen …</p> : error ? <div className="supportError">{error}</div> : tickets.length===0 ? <div className="supportEmpty"><Ticket size={30}/><h2>Noch keine Anfragen</h2><p>Wenn du Hilfe brauchst, kannst du jederzeit eine Anfrage erstellen.</p></div> :
      tickets.map(ticket=><a className="supportTicketRow" href={`/support/${ticket.id}`} key={ticket.id}><span className="supportTicketIcon"><Ticket size={18}/></span><span className="supportTicketMeta"><strong>#{ticket.ticket_number} · {ticket.subject}</strong><small>{ticket.category} · Aktualisiert {new Date(ticket.updated_at).toLocaleString("de-DE")}</small></span><span className="supportStatus">{statusLabels[ticket.status]||ticket.status}</span><ArrowRight size={16}/></a>)}
    </section>
  </main>;
}
