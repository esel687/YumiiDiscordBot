"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LoaderCircle, ShieldCheck, Users } from "lucide-react";

type Staff = { discord_user_id:string; username:string|null; display_name:string|null; staff_role:string; active:boolean; protected:boolean };
type Ticket = { id:string; ticket_number:number; requester_username:string; subject:string; status:string; priority:string; category:string; updated_at:string; assigned_to:string|null };

export default function SupportTeamPage(){
 const [staff,setStaff]=useState<Staff|null>(null);const [members,setMembers]=useState<Staff[]>([]);const [tickets,setTickets]=useState<Ticket[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{Promise.all([fetch("/api/support/staff",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Kein Teamzugriff.");setStaff(d.staff);setMembers(d.members||[]);}),fetch("/api/support/tickets",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Tickets konnten nicht geladen werden.");setTickets(d.tickets||[]);})]).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 return <main className="supportShell"><section className="supportHero"><div className="eyebrow"><ShieldCheck size={14}/> INTERNER BEREICH</div><h1>Support-Team</h1><p>Ticketübersicht und Teamstatus. Interne Notizen sind nur für berechtigte Teammitglieder sichtbar.</p></section>
 {loading?<p className="supportLoading"><LoaderCircle/> Team-Bereich wird geladen …</p>:error?<p className="supportError">{error}</p>:<><section className="supportTeamCard"><h2><Users size={18}/> Teammitglieder</h2><p>Deine Rolle: <strong>{staff?.staff_role}</strong></p><div className="supportStaffList">{members.map(m=><div key={m.discord_user_id}><strong>{m.display_name||m.username||m.discord_user_id}</strong><span>{m.staff_role}{m.protected?" · geschützt":""}{!m.active?" · inaktiv":""}</span></div>)}</div></section><section className="supportTicketList"><h2>Alle Tickets ({tickets.length})</h2>{tickets.map(t=><a className="supportTicketRow" href={"/support/"+t.id} key={t.id}><span className="supportTicketMeta"><strong>#{t.ticket_number} · {t.subject}</strong><small>{t.requester_username} · {t.category} · {t.priority}</small></span><span className="supportStatus">{t.status}</span><ArrowRight size={16}/></a>)}</section></>}</main>;
}
