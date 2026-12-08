"use client";
import {useEffect,useState} from "react";
import {Bot,ArrowLeft,ArrowRight,LockKeyhole,ShieldCheck,Plus,CheckCircle2,RefreshCw} from "lucide-react";
type Guild={id:string;name:string;icon:string|null;owner:boolean;permissions?:string};
type User={id:string;username:string;global_name:string|null;avatar:string|null};
function ServerCard({guild,installed}:{guild:Guild;installed:boolean}){return <article className="serverCard"><span className="serverAvatar">{guild.icon?<img src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=96`} alt=""/>:guild.name.slice(0,1).toUpperCase()}</span><span className="serverInfo"><strong>{guild.name}</strong><small>{guild.owner?"Server-Inhaber":"Administrator"}</small></span>{installed?<a className="serverCheck manageServerLink" href={`/dashboard/${guild.id}`}>Verwalten <ArrowRight size={14}/></a>:<a className="serverCheck addServerLink" href={`/api/bot/invite?guild_id=${guild.id}`}><Plus size={14}/> Hinzufügen</a>}</article>}
export default function Dashboard(){
 const[user,setUser]=useState<User|null>(null),[guilds,setGuilds]=useState<Guild[]>([]),[installedIds,setInstalledIds]=useState<string[]|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState<string|null>(null);
 useEffect(()=>{let active=true;(async()=>{try{
   // Load the user and Discord guild list first. The guild endpoint may rotate
   // the OAuth refresh token, so do not call the bot guild endpoint in parallel.
   const [meR,gR]=await Promise.all([
     fetch("/api/auth/me",{cache:"no-store"}),
     fetch("/api/auth/guilds",{cache:"no-store"})
   ]);
   const [me,gd]=await Promise.all([
     meR.json().catch(()=>({})),
     gR.json().catch(()=>({}))
   ]);
   if(!active)return;
   setUser(me.user??null);
   setGuilds(Array.isArray(gd.guilds)?gd.guilds:[]);
   if(!meR.ok){setError(me.error??"Deine Anmeldung konnte nicht geprüft werden.");setInstalledIds([]);return;}
   if(!gR.ok){setError(gd.error??"Discord konnte deine Serverliste gerade nicht laden.");setInstalledIds([]);return;}
   const bR=await fetch("/api/bot/guilds",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({guildIds:gd.guilds.map((guild:Guild)=>guild.id)}),cache:"no-store"});
   const b=await bR.json().catch(()=>({}));
   if(!active)return;
   if(bR.ok)setInstalledIds(Array.isArray(b.guildIds)?b.guildIds:[]);
   else{setError(b.error??`Bot-Serverliste konnte nicht geladen werden (HTTP ${bR.status}).`);setInstalledIds([]);}
 }catch{if(active){setError("Die Verbindung zum Dashboard-Server ist fehlgeschlagen.");setInstalledIds([]);}}
 finally{if(active)setLoading(false);}})();return()=>{active=false;}},[]);
 if(loading)return <main className="dashboardShell"><p className="moduleNotice">Dashboard wird geladen …</p></main>;
 if(!user){if(typeof window!=="undefined")window.location.replace("/");return <main className="dashboardShell"><a className="brand" href="/"><span className="brandIcon"><Bot/></span><span>Lunova<span className="accent">Bot</span></span></a><section className="dashboardIntro"><h1>Bitte melde dich an</h1><p>Du benötigst eine Discord-Anmeldung, um deine Server zu sehen.</p><a className="heroCta" href="/api/auth/discord"><LockKeyhole size={16}/> Mit Discord anmelden</a></section></main>;}
 const installed=new Set(installedIds??[]),installedGuilds=guilds.filter(g=>installed.has(g.id)),addable=guilds.filter(g=>!installed.has(g.id));
 return <main className="dashboardShell"><section className="dashboardIntro"><a className="backLink" href="/"><ArrowLeft size={15}/> Zur Startseite</a><div className="eyebrow"><ShieldCheck size={14}/> DEINE COMMUNITYS</div><h1>Dein Dashboard</h1><p>Hier kannst du LunovaBot auf Servern verwalten, auf denen du Serverbesitzer oder Administrator bist.</p></section>{error&&<div className="emptyServers"><RefreshCw size={15}/> {error}</div>}<section className="dashboardServers"><div className="sectionHead"><div><h2><CheckCircle2 size={18}/> LunovaBot ist bereits auf dem Server</h2><p>{installedGuilds.length} Server mit installiertem LunovaBot</p></div><span className="serverCount">{installedGuilds.length} SERVER</span></div>{installedGuilds.length?<div className="serverGrid">{installedGuilds.map(g=><ServerCard key={g.id} guild={g} installed/>)}</div>:<div className="emptyServers">LunovaBot ist noch auf keinem deiner verwaltbaren Server installiert.</div>}</section><section className="dashboardServers"><div className="sectionHead"><div><h2><Plus size={18}/> LunovaBot hinzufügen</h2><p>{addable.length} weitere Server, auf denen du Administrator bist und LunovaBot installieren kannst</p></div><span className="serverCount">{addable.length} SERVER</span></div>{addable.length?<div className="serverGrid">{addable.map(g=><ServerCard key={g.id} guild={g} installed={false}/>)}</div>:<div className="emptyServers">Alle Server, auf denen du LunovaBot hinzufügen kannst, haben den Bot bereits installiert.</div>}</section></main>;
}
