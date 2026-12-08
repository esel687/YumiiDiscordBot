import {NextResponse} from "next/server";
import {readSession,type DiscordGuild} from "@/lib/session";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 const session=await readSession();if(!session)return NextResponse.json({error:"Nicht angemeldet."},{status:401});
 const token=process.env.DISCORD_TOKEN;if(!token)return NextResponse.json({error:"DISCORD_TOKEN fehlt."},{status:503});
 try{
  const ur=await fetch("https://discord.com/api/v10/users/@me/guilds?limit=200",{headers:{Authorization:`Bearer ${session.accessToken}`},cache:"no-store"});
  if(!ur.ok)return NextResponse.json({error:"Discord-Anmeldung abgelaufen. Bitte erneut anmelden."},{status:401});
  const guilds=await ur.json() as DiscordGuild[];
  const manageable=guilds.filter(g=>{try{return g.owner||(BigInt(g.permissions)&0x8n)===0x8n;}catch{return false;}});
  const ids:string[]=[];
  for(let i=0;i<manageable.length;i+=5){const batch=manageable.slice(i,i+5);const found=await Promise.all(batch.map(async g=>{const r=await fetch(`https://discord.com/api/v10/guilds/${g.id}`,{headers:{Authorization:`Bot ${token}`},cache:"no-store"});if(r.status===200)return g.id;if(r.status===404)return null;throw new Error(`Discord status ${r.status}`);}));ids.push(...found.filter((x):x is string=>Boolean(x)));}
  return NextResponse.json({guildIds:ids},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
 }catch(e){console.error("LunovaBot guild lookup error",e);return NextResponse.json({error:"Discord-Verbindung fehlgeschlagen."},{status:502});}
}
