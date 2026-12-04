"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText, LoaderCircle, Paperclip, Send, Shield, Ticket, Upload } from "lucide-react";

type TicketData = { id:string; ticket_number:number; subject:string; description:string; status:string; priority:string; category:string; requester_discord_id:string };
type Message = { id:string; author_discord_id:string; author_name:string; author_type:string; body:string; visibility:string; created_at:string };
type Attachment = { id:string; file_name:string; mime_type:string; file_size:number; created_at:string };

export default function SupportTicketPage() {
  const params = useParams<{ ticketId:string }>();
  const ticketId = params.ticketId;
  const [ticket,setTicket] = useState<TicketData|null>(null);
  const [messages,setMessages] = useState<Message[]>([]);
  const [attachments,setAttachments] = useState<Attachment[]>([]);
  const [isStaff,setIsStaff] = useState(false);
  const [message,setMessage] = useState("");
  const [internal,setInternal] = useState(false);
  const [file,setFile] = useState<File|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [sending,setSending] = useState(false);
  const [saving,setSaving] = useState(false);
  const [uploading,setUploading] = useState(false);

  async function loadTicket() {
    const response = await fetch("/api/support/tickets/"+ticketId,{cache:"no-store"});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ticket nicht gefunden.");
    setTicket(data.ticket);
    setMessages(data.messages || []);
    setAttachments(data.attachments || []);
    setIsStaff(Boolean(data.isStaff));
  }

  useEffect(() => {
    if (!ticketId) return;
    loadTicket().catch(e=>setError(e.message)).finally(()=>setLoading(false));
  },[ticketId]);

  async function updateTicket(patch:Record<string,string>) {
    setSaving(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/support/tickets/"+ticketId,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(patch)});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Änderung fehlgeschlagen.");
      setTicket(data.ticket);
      setNotice("Änderung gespeichert.");
    } catch(e) { setError(e instanceof Error?e.message:"Änderung fehlgeschlagen."); }
    finally { setSaving(false); }
  }

  async function sendMessage(event:FormEvent) {
    event.preventDefault();setSending(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/support/tickets/"+ticketId,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,internal})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Nachricht fehlgeschlagen.");
      setMessage("");setInternal(false);await loadTicket();setNotice("Nachricht gesendet.");
    } catch(e) { setError(e instanceof Error?e.message:"Nachricht fehlgeschlagen."); }
    finally { setSending(false); }
  }

  async function uploadFile(event:FormEvent) {
    event.preventDefault();
    if(!file)return;
    setUploading(true);setError("");setNotice("");
    try {
      const form=new FormData();form.append("file",file);
      const response=await fetch("/api/support/tickets/"+ticketId+"/attachments",{method:"POST",body:form});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Upload fehlgeschlagen.");
      setFile(null);await loadTicket();setNotice("Datei hochgeladen.");
    } catch(e) { setError(e instanceof Error?e.message:"Upload fehlgeschlagen."); }
    finally { setUploading(false); }
  }

  if(loading)return <main className="supportShell"><p className="supportLoading"><LoaderCircle/> Ticket wird geladen …</p></main>;
  if(error&&!ticket)return <main className="supportShell"><p className="supportError">{error}</p></main>;
  if(!ticket)return <main className="supportShell"><p className="supportError">Ticket nicht gefunden.</p></main>;

  return <main className="supportShell">
    <a className="supportBackLink" href="/support"><ArrowLeft size={15}/> Zurück zum Support</a>
    <section className="supportHero"><div className="eyebrow"><Ticket size={14}/> TICKET #{ticket.ticket_number}</div><h1>{ticket.subject}</h1><p>{ticket.category} · {ticket.status} · Priorität: {ticket.priority}</p></section>
    {isStaff&&<section className="supportTeamControls">
      <label>Status <select disabled={saving} value={ticket.status} onChange={e=>updateTicket({status:e.target.value})}><option value="open">Offen</option><option value="in_progress">In Bearbeitung</option><option value="waiting_user">Wartet auf Nutzer</option><option value="waiting_team">Wartet auf Team</option><option value="resolved">Gelöst</option><option value="closed">Geschlossen</option></select></label>
      <label>Priorität <select disabled={saving} value={ticket.priority} onChange={e=>updateTicket({priority:e.target.value})}><option value="low">Niedrig</option><option value="normal">Normal</option><option value="high">Hoch</option><option value="urgent">Dringend</option></select></label>
    </section>}
    {notice&&<p className="supportNotice">{notice}</p>}
    <section className="supportConversation">{messages.map(item=><article className={item.visibility==="internal"?"supportMessage supportInternal":"supportMessage"} key={item.id}>
      <header><strong>{item.author_name||"Support"}</strong>{item.visibility==="internal"&&<span><Shield size={12}/> Interne Notiz</span>}<time>{new Date(item.created_at).toLocaleString("de-DE")}</time></header><p>{item.body}</p>
    </article>)}</section>
    <section className="supportAttachments"><h2><Paperclip size={17}/> Anhänge</h2>
      {attachments.length===0?<p className="supportHint">Noch keine Dateien angehängt.</p>:attachments.map(item=><a className="supportAttachment" href={"/api/support/attachments/"+item.id} target="_blank" rel="noreferrer" key={item.id}><FileText size={17}/><span>{item.file_name}</span><small>{(item.file_size/1024/1024).toFixed(2)} MB</small></a>)}
      {!["closed","resolved"].includes(ticket.status)&&<form className="supportUploadForm" onSubmit={uploadFile}><input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,.txt" onChange={e=>setFile(e.target.files?.[0]||null)}/><button className="supportSecondaryButton" type="submit" disabled={!file||uploading}>{uploading?<LoaderCircle size={15}/>:<Upload size={15}/>} Datei hochladen</button><small>PNG, JPG, WEBP, PDF oder TXT · maximal 10 MB</small></form>}
    </section>
    {error&&<p className="supportError">{error}</p>}
    {!["closed","resolved"].includes(ticket.status)&&<form className="supportReplyForm" onSubmit={sendMessage}>
      <label htmlFor="reply-message">{isStaff?"Antwort oder interne Notiz":"Deine Nachricht"}</label>
      <textarea id="reply-message" rows={4} maxLength={12000} required value={message} onChange={e=>setMessage(e.target.value)} placeholder="Schreibe eine Nachricht …"/>
      {isStaff&&<label className="supportCheckbox"><input type="checkbox" checked={internal} onChange={e=>setInternal(e.target.checked)}/> Nur für das Team (interne Notiz)</label>}
      <button className="supportPrimaryButton" disabled={sending}>{sending?<LoaderCircle size={16}/>:<Send size={16}/>} Senden</button>
    </form>}
  </main>;
}
