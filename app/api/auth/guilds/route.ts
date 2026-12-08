import {NextResponse} from "next/server";
import {readSession,type DiscordGuild} from "@/lib/session";
export const dynamic="force-dynamic";
export async function GET(){
 const session=await readSession();if(!session)return NextResponse.json({error:"Nicht angemeldet."},{status:401});
 try{
  const r=await fetch("https://discord.com/api/v10/users/@me/guilds?limit=200",{headers:{Authorization:`Bearer ${session.accessToken}`},cache:"no-store"});
  if(!r.ok)return NextResponse.json({error:"Discord-Anmeldung abgelaufen. Bitte melde dich erneut an."},{status:401});
  const all=await r.json() as DiscordGuild[];
  const manageable=all.filter(g=>{try{return g.owner||(BigInt(g.permissions)&0x8n)===0x8n;}catch{return false;}}).sort((a,b)=>Number(b.owner)-Number(a.owner));
  return NextResponse.json({guilds:manageable},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
 }catch{return NextResponse.json({error:"Discord-Verbindung fehlgeschlagen."},{status:502});}
}
