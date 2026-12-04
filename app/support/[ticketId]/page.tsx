"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle, Send, Shield, Ticket } from "lucide-react";

type TicketData = { id:string; ticket_number:number; subject:string; description:string; status:string; priority:string; category:string; requester_discord_id:string };
type Message = { id:string; author_discord_id:string; author_name:string; author_type:string; body:string; visibility:string; created_at:string };

export default function SupportTicketPage({params}:{params:Promise<{ticketId:string}>}) {
  const [ticketId,setTicketId]=useState("");
  const [ticket,setTicket]=useState<TicketData|null>(null);
  const [messages,setMessages]=useState<Message[]>([]);
  const [isStaff,setIsStaff]=useState(false);
  const [message,setMessage]=useState("");
  const [internal,setInternal]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [sending,setSending]=useState(false);\n  const [saving,setSaving]=useState(false);
  useEffect(()=>{params.then(p=>setTicketId(p.ticketId));},[params]);
  useEffect(()=>{if(!ticketId)return;fetch("/api/support/tickets/"+ticketId,{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Ticket nicht gefunden.");setTicket(d.ticket);setMessages(d.messages||[]);setIsStaff(Boolean(d.isStaff));}).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[ticketId]);
  async function updateTicket(patch:Record<string,string>){setSaving(true);setError("");try{const r=await fetch("/api/support/tickets/"+ticketId,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(patch)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Änderung fehlgeschlagen.");setTicket(d.ticket);}catch(e){setError(e instanceof Error?e.message:"Änderung fehlgeschlagen.");}finally{setSaving(false);}}\n  async function sendMessage(e:FormEvent){e.preventDefault();setSending(true);setError("");try{const r=await fetch("/api/support/tickets/"+ticketId,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,internal})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Nachricht fehlgeschlagen.");setMessage("");setInternal(false);const reload=await fetch("/api/support/tickets/"+ticketId,{cache:"no-store"});const data=await reload.json();setTicket(data.ticket);setMessages(data.messages||[]);}catch(e){setError(e instanceof Error?e.message:"Nachricht fehlgeschlagen.");}finally{setSending(false);}}
  if(loading)return <main className="supportShell"><p className="supportLoading"><LoaderCircle/> Ticket wird geladen …</p></main>;
  if(error&&!ticket)return <main className="supportShell"><p className="supportError">{error}</p></main>;
  if(!ticket)return <main className="supportShell"><p className="supportError">Ticket nicht gefunden.</p></main>;
  return <main className="supportShell"><a className="supportBackLink" href="/support"><ArrowLeft size={15}/> Zurück zum Support</a>
    <section className="supportHero"><div className="eyebrow"><Ticket size={14}/> TICKET #{ticket.ticket_number}</div><h1>{ticket.subject}</h1><p>{ticket.category} · {ticket.status} · Priorität: {ticket.priority}</p></section>
    {isStaff&&<section className="supportTeamControls"><label>Status <select disabled={saving} value={ticket.status} onChange={e=>updateTicket({status:e.target.value})}><option value="open">Offen</option><option value="in_progress">In Bearbeitung</option><option value="waiting_user">Wartet auf Nutzer</option><option value="waiting_team">Wartet auf Team</option><option value="resolved">Gelöst</option><option value="closed">Geschlossen</option></select></label><label>Priorität <select disabled={saving} value={ticket.priority} onChange={e=>updateTicket({priority:e.target.value})}><option value="low">Niedrig</option><option value="normal">Normal</option><option value="high">Hoch</option><option value="urgent">Dringend</option></select></label></section>}<section className="supportConversation">{messages.map(item=><article className={item.visibility==="internal"?"supportMessage supportInternal":"supportMessage"} key={item.id}><header><strong>{item.author_name||"Support"}</strong>{item.visibility==="internal"&&<span><Shield size={12}/> Interne Notiz</span>}<time>{new Date(item.created_at).toLocaleString("de-DE")}</time></header><p>{item.body}</p></article>)}</section>
    {error&&<p className="supportError">{error}</p>}
    {!["closed","resolved"].includes(ticket.status)&&<form className="supportReplyForm" onSubmit={sendMessage}><label htmlFor="reply-message">{isStaff?"Antwort oder interne Notiz":"Deine Nachricht"}</label><textarea id="reply-message" rows={4} maxLength={12000} required value={message} onChange={e=>setMessage(e.target.value)} placeholder="Schreibe eine Nachricht …"/>{isStaff&&<label className="supportCheckbox"><input type="checkbox" checked={internal} onChange={e=>setInternal(e.target.checked)}/> Nur für das Team (interne Notiz)</label>}<button className="supportPrimaryButton" disabled={sending}>{sending?<LoaderCircle size={16}/>:<Send size={16}/>} Senden</button></form>}
  </main>;
}
