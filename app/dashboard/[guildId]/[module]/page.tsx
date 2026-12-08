"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, CirclePause, Save, LoaderCircle, Gift, Headphones, Bell, UserPlus, Users, ShieldCheck, Ban, Link2, Tags, ClipboardList, MessageSquare, Music, ListMusic, ExternalLink, Radio } from "lucide-react";

const modules: Record<string, any> = {
 music:{title:"Musik",description:"Ein eigener Musikplayer für deinen Discord-Server – mit Warteschlange und DJ-Steuerung.",icon:Music,section:"Musikplayer-Einstellungen",help:"Aktiviere den Musikplayer und lege DJ-Rolle, Standardlautstärke und Warteschlangenlimit fest."},
 giveaways:{title:"Giveaways",description:"Veranstalte Gewinnspiele für deine Community.",icon:Gift,section:"Giveaway-Einstellungen",help:"Lege fest, in welchem Kanal LunovaBot neue Gewinnspiele veröffentlichen soll."},
 voiceMaster:{title:"Temp Voice",description:"Erstelle automatisch persönliche Sprachkanäle.",icon:Headphones,section:"Sprachkanäle",help:"Wähle den Startkanal und die Einstellungen für persönliche Sprachräume."},
 welcome:{title:"Willkommensnachrichten",description:"Begrüße neue Mitglieder automatisch.",icon:Bell,section:"Willkommensnachricht",help:"Gestalte die Nachricht, die neue Mitglieder beim Beitritt erhalten."},
 autorole:{title:"Auto Role",description:"Weise neuen Mitgliedern automatisch eine Rolle zu.",icon:UserPlus,section:"Automatische Rolle",help:"Die ausgewählte Rolle wird neuen Mitgliedern beim Beitritt zugewiesen."},
 rolePrefix:{title:"Rollen-Präfix",description:"Zeige ein Präfix vor dem Servernamen eines Mitglieds an, sobald es eine bestimmte Rolle erhält.",icon:Tags,section:"Präfix-Regeln",help:"LunovaBot setzt das Präfix als Server-Spitznamen, zum Beispiel Member | Alex."},
 selfroles:{title:"Self Roles",description:"Lass Mitglieder ihre Rollen selbst auswählen.",icon:Users,section:"Rollen-Auswahl",help:"Wähle den Kanal und die Rollen für dein Rollen-Panel."},
 automod:{title:"KI-Auto-Mod",description:"Erkenne problematische Nachrichten automatisch mit KI.",icon:ShieldCheck,section:"KI-Moderation",help:"Lege den Log-Kanal und die Moderationsaktion fest."},
 aiChat:{title:"KI-Chat",description:"Lass Mitglieder LunovaBot direkt in Discord Fragen stellen.",icon:MessageSquare,section:"KI-Chat",help:"Mitglieder können den Bot mit /ki ansprechen und Fragen stellen."},
 antiSpam:{title:"Anti Spam",description:"Erkenne und verhindere schnelles Zuspammen.",icon:Ban,section:"Spam-Erkennung",help:"Bestimme, wie viele Nachrichten innerhalb des Zeitfensters erlaubt sind."},
 antiLinks:{title:"Anti Links",description:"Begrenze unerwünschte Links auf deinem Server.",icon:Link2,section:"Link-Filter",help:"Erlaubte Domains bleiben verfügbar. Andere Links können gelöscht werden."},
 logs:{title:"Logs",description:"Behalte Moderationsaktionen und wichtige Serverereignisse im Blick.",icon:ClipboardList,section:"Log-Einstellungen",help:"Wähle einen zentralen Kanal und aktiviere die Ereignisse, die LunovaBot dort protokollieren soll."}
};

function getYouTubeVideoId(url?: string | null) {
 if (!url) return null;
 try {
  const parsed = new URL(url);
  if (parsed.hostname === "youtu.be") return parsed.pathname.slice(1).split("/")[0] || null;
  if (parsed.hostname.endsWith("youtube.com")) {
   if (parsed.pathname === "/watch") return parsed.searchParams.get("v");
   const parts = parsed.pathname.split("/").filter(Boolean);
   if (["embed", "shorts", "live"].includes(parts[0])) return parts[1] || null;
  }
 } catch {}
 return null;
}

export default function ModuleDashboardPage(){
 const params=useParams<{guildId:string;module:string}>(), guildId=params.guildId, key=params.module, info=modules[key];
 const [settings,setSettings]=useState<any>(null),[channels,setChannels]=useState<any[]>([]),[roles,setRoles]=useState<any[]>([]);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");\n const [musicState,setMusicState]=useState<any>(null),[musicError,setMusicError]=useState(""),[musicLoading,setMusicLoading]=useState(false);
 useEffect(()=>{if(!info){setLoading(false);return;} Promise.all([
 fetch("/api/bot/settings?guildId="+encodeURIComponent(guildId),{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"Einstellungen konnten nicht geladen werden.");return d;}),
 fetch("/api/bot/resources?guildId="+encodeURIComponent(guildId),{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"Serverdaten konnten nicht geladen werden.");return d;})
 ]).then(([s,r])=>{setSettings(s.settings);setChannels(r.channels||[]);setRoles(r.roles||[]);}).catch(e=>setError(e.message||"Daten konnten nicht geladen werden.")).finally(()=>setLoading(false));},[guildId,key]);
 useEffect(()=>{
  if(key!=="music")return;
  let active=true;
  const loadMusic=async()=>{
   try{
    const response=await fetch("/api/bot/music?guildId="+encodeURIComponent(guildId),{cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||"Musikstatus konnte nicht geladen werden.");
    if(active){setMusicState(data);setMusicError("");}
   }catch(e:any){if(active)setMusicError(e.message||"Musikstatus ist nicht verfügbar.");}
   finally{if(active)setMusicLoading(false);}
  };
  setMusicLoading(true);loadMusic();
  const timer=window.setInterval(loadMusic,5000);
  return()=>{active=false;window.clearInterval(timer);};
 },[guildId,key]);
 const currentSong=musicState?.current||null;
 const youtubeVideoId=getYouTubeVideoId(currentSong?.url);

 const value=settings?.[key]||{}, update=(patch:any)=>setSettings((s:any)=>({...s,[key]:{...s[key],...patch}}));
 const textChannels=useMemo(()=>channels.filter(c=>[0,5,15,16].includes(c.type)),[channels]), voiceChannels=useMemo(()=>channels.filter(c=>c.type===2),[channels]), categories=useMemo(()=>channels.filter(c=>c.type===4),[channels]);
 async function save(){setSaving(true);setError("");setNotice("");try{const r=await fetch("/api/bot/settings?guildId="+encodeURIComponent(guildId),{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({settings})});const d=await r.json();if(!r.ok)throw Error(d.error||"Speichern fehlgeschlagen.");setSettings(d.settings);setNotice("Änderungen gespeichert.");}catch(e:any){setError(e.message||"Speichern fehlgeschlagen.");}finally{setSaving(false);}}
 if(loading)return <main className="dashboardShell ticket-page"><div className="ticket-loading"><LoaderCircle className="ticket-spin"/> Modul wird geladen …</div></main>;
 if(!info)return <main className="dashboardShell ticket-page"><button className="ticket-back" onClick={()=>window.location.assign("/dashboard/"+guildId)}><ArrowLeft size={16}/> Zur Serververwaltung</button><div className="ticket-alert ticket-alert-error">Dieses Modul wurde nicht gefunden.</div></main>;
 const Icon=info.icon;
 const channelField=(label:string,name:string,list:any[],empty:string)=><label className="ticket-field"><span>{label}</span><span className="ticket-select-wrap"><select value={value[name]||""} onChange={e=>update({[name]:e.target.value})}><option value="">{empty}</option>{list.map(c=><option key={c.id} value={c.id}>#{c.name}</option>)}</select></span></label>;
 const textField=(label:string,name:string,placeholder="")=><label className="ticket-field"><span>{label}</span><input value={value[name]||""} placeholder={placeholder} onChange={e=>update({[name]:e.target.value})}/></label>;
 const numberField=(label:string,name:string,def:number,min:number,max:number)=><label className="ticket-field"><span>{label}</span><input type="number" min={min} max={max} value={value[name]??def} onChange={e=>update({[name]:Number(e.target.value)})}/></label>;
 const actionField=<label className="ticket-field"><span>Aktion</span><select value={value.action||"delete_warn"} onChange={e=>update({action:e.target.value})}><option value="delete_warn">Löschen und warnen</option><option value="delete">Nur löschen</option></select></label>;
 return <main className="dashboardShell ticket-page">
  <div className="ticket-topline"><button className="ticket-back" onClick={()=>window.location.assign("/dashboard/"+guildId)}><ArrowLeft size={16}/> Zur Serververwaltung</button><a className="ticket-doc" href="#" onClick={e=>e.preventDefault()}><BookOpen size={16}/> Dokumentation</a></div>
  <header className="ticket-page-head"><div><h1>{info.title}</h1><p>{info.description}</p></div></header>
  {error&&<div className="ticket-alert ticket-alert-error" role="alert">{error}</div>}{notice&&<div className="ticket-alert" role="status">{notice}</div>}
  {settings&&<>
   <section className={value.enabled?"ticket-status ticket-status-on":"ticket-status"}><div className="ticket-status-copy">{value.enabled?<CheckCircle2 size={22}/>:<CirclePause size={22}/>}<div><strong>{value.enabled?"Modul aktiviert":"Modul deaktiviert"}</strong><p>{value.enabled?"Dieses Modul ist aktuell aktiv. Du kannst es jederzeit deaktivieren.":"Dieses Modul ist aktuell deaktiviert. Aktiviere es, um die Funktion zu nutzen."}</p></div></div><button className="ticket-button ticket-button-outline" onClick={()=>update({enabled:!value.enabled})}>{value.enabled?"Deaktivieren":"Aktivieren"}</button></section>
   <section className="ticket-card"><div className="ticket-card-head"><div><h2><Icon size={19} style={{display:"inline",verticalAlign:"middle",marginRight:8}}/>{info.section}</h2><p>{info.help}</p></div></div>
    <div className="ticket-fields">
     {key==="music"&&<><label className="ticket-field"><span>DJ-Rolle (optional)</span><select value={value.djRoleId||""} onChange={e=>update({djRoleId:e.target.value})}><option value="">Alle dürfen Musik steuern</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select><small>Wenn eine Rolle ausgewählt ist, dürfen nur DJs und Server-Admins pausieren, überspringen oder die Wiedergabe beenden.</small></label>{numberField("Standardlautstärke in Prozent","defaultVolume",70,1,100)}{numberField("Maximale Warteschlangenlänge","maxQueueSize",100,10,200)}<p className="ticket-help">LunovaBot spielt Musik über DisTube mit YouTube- und SoundCloud-Unterstützung. Die aktuelle Wiedergabe und Warteschlange erscheinen unten automatisch im Live-Player.</p></>}
     {key==="giveaways"&&channelField("Giveaway-Kanal","channelId",textChannels,"Aktuellen Kanal verwenden")}
     {key==="voiceMaster"&&<>{channelField("Beitreten-zum-Erstellen-Kanal","joinChannelId",voiceChannels,"Sprachkanal auswählen …")}{channelField("Kategorie für temporäre Räume","categoryId",categories,"Keine Kategorie")}{textField("Raumname","nameTemplate","Raum von {username}")}{numberField("Nutzerlimit (0 = unbegrenzt)","userLimit",0,0,99)}</>}
     {key==="welcome"&&<>{channelField("Willkommens-Kanal","channelId",textChannels,"Kanal auswählen …")}{textField("Embed-Titel","title")}{<label className="ticket-field"><span>Willkommensnachricht</span><textarea rows={4} value={value.message||""} onChange={e=>update({message:e.target.value})}/><small>Platzhalter: {"{user}"}, {"{username}"}, {"{server}"}</small></label>}<label className="ticket-field"><span>Embed-Farbe</span><input type="color" value={value.color||"#22d3ee"} onChange={e=>update({color:e.target.value})}/></label><label className="ticket-check"><input type="checkbox" checked={value.mentionUser!==false} onChange={e=>update({mentionUser:e.target.checked})}/> Mitglied erwähnen</label></>}
     {key==="autorole"&&<label className="ticket-field"><span>Automatische Rolle</span><select value={value.roleId||""} onChange={e=>update({roleId:e.target.value})}><option value="">Rolle auswählen …</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
     {key==="rolePrefix"&&<><p className="ticket-help">Für jede ausgewählte Rolle kannst du ein eigenes Präfix festlegen. Das Präfix erscheint im Server-Spitznamen des Mitglieds. LunovaBot benötigt die Berechtigung „Spitznamen verwalten“ und muss in der Rollenliste über den betroffenen Rollen stehen.</p>{(value.mappings||[]).map((item:any,index:number)=><div className="ticket-field" key={index}><span>Regel {index+1}</span><select value={item.roleId||""} onChange={e=>update({mappings:value.mappings.map((row:any,i:number)=>i===index?{...row,roleId:e.target.value}:row)})}><option value="">Rolle auswählen …</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select><input maxLength={16} value={item.prefix||""} placeholder="z. B. Member" onChange={e=>update({mappings:value.mappings.map((row:any,i:number)=>i===index?{...row,prefix:e.target.value}:row)})}/><button type="button" className="ticket-button ticket-button-outline" onClick={()=>update({mappings:value.mappings.filter((_:any,i:number)=>i!==index)})}>Entfernen</button></div>)}<button type="button" className="ticket-button ticket-button-outline" disabled={(value.mappings||[]).length>=25} onClick={()=>update({mappings:[...(value.mappings||[]),{roleId:"",prefix:""}]})}>+ Präfix-Regel hinzufügen</button></>}

     {key==="selfroles"&&<>{channelField("Rollen-Auswahl-Kanal","channelId",textChannels,"Kanal auswählen …")}<label className="ticket-field"><span>Auswählbare Rollen</span><select multiple value={(value.roles||[]).map((r:any)=>typeof r==="string"?r:r.id)} onChange={e=>update({roles:Array.from(e.target.selectedOptions).map(o=>({id:o.value,label:roles.find(r=>r.id===o.value)?.name||"Rolle"}))})}>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select><small>Mehrfachauswahl mit STRG oder CMD.</small></label>{textField("Panel-Titel","panelTitle","Deine Rollen")}<label className="ticket-field"><span>Beschreibung</span><textarea rows={3} value={value.panelDescription||""} onChange={e=>update({panelDescription:e.target.value})}/></label></>}
     {key==="automod"&&<>{channelField("Moderations-Log-Kanal","logChannelId",textChannels,"Kein Log-Kanal")}<label className="ticket-field"><span>Aktion bei Beleidigungen</span><select value={value.action||"delete_warn"} onChange={e=>update({action:e.target.value})}><option value="delete_warn">Nachricht löschen und warnen</option><option value="delete">Nur Nachricht löschen</option><option value="delete_timeout">Nachricht löschen und Timeout verhängen</option></select></label>{value.action==="delete_timeout"&&numberField("Timeout-Dauer in Minuten","timeoutMinutes",10,1,40320)}<label className="ticket-field"><span>Erkennungs-Schwelle</span><select value={String(value.threshold??0.82)} onChange={e=>update({threshold:Number(e.target.value)})}><option value="0.65">Niedrig</option><option value="0.82">Normal</option><option value="0.92">Hoch</option></select></label><p className="ticket-help">Ein Timeout funktioniert nur, wenn LunovaBot die Berechtigung „Mitglieder timeouten“ hat und seine höchste Rolle über der Rolle des Mitglieds steht. Discord erlaubt maximal 28 Tage.</p></>}
     {key==="antiSpam"&&<>{numberField("Maximale Nachrichten","maxMessages",5,2,15)}{numberField("Zeitfenster in Sekunden","intervalSeconds",6,2,30)}{actionField}</>}

     {key==="logs"&&<>{channelField("Log-Kanal","channelId",textChannels,"Log-Kanal auswählen …")}
      <div className="ticket-log-options"><strong>Zu protokollierende Ereignisse</strong><p>Diese Einstellungen gelten für den ausgewählten Log-Kanal.</p>
       {[
        ["moderation","Moderationsaktionen (KI-Auto-Mod, Anti Spam, Anti Links)"],
        ["messageDelete","Gelöschte Nachrichten"],
        ["messageEdit","Bearbeitete Nachrichten"],
        ["memberJoin","Mitglieder-Beitritte"],
        ["memberLeave","Mitglieder-Austritte"],
        ["memberUpdate","Mitgliedsrollen und Nickname-Änderungen"],
        ["bans","Banns und Entbannungen"],
        ["channels","Erstellte, gelöschte und bearbeitete Kanäle"],
        ["roles","Erstellte, gelöschte und bearbeitete Rollen"],
        ["voice","Sprachkanal-Beitritte und -Wechsel"]
       ].map(([name,label])=><label className="ticket-check" key={name}><input type="checkbox" checked={value[name]!==false} onChange={e=>update({[name]:e.target.checked})}/>{label}</label>)}
      </div>
     </>}
     {key==="antiLinks"&&<><label className="ticket-field"><span>Erlaubte Domains</span><textarea rows={5} placeholder={"youtube.com\ndiscord.com\ntwitch.tv"} value={(value.allowedDomains||[]).join("\n")} onChange={e=>update({allowedDomains:e.target.value.split(/\r?\n/).map((d:string)=>d.trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").split(/[\s/:?#]/)[0]).filter(Boolean)})}/><small>Eine Domain pro Zeile, maximal 100 Domains.</small></label>{channelField("Ausnahme-Kanal (Links immer erlaubt)","allowedChannelId",textChannels,"Keine Ausnahme")}{actionField}</>}
    </div>
    <section className="module-discord-preview">
     <div className="ticket-card-head"><div><h2>Discord-Vorschau</h2><p>So wird die Nachricht von LunovaBot auf deinem Server dargestellt. Änderungen werden sofort übernommen.</p></div></div>
     <div className="discordPreview">
      <div className="discordPreviewTop"><span>VORSCHAU · DISCORD</span><span>LIVE</span></div>
      <div className="discordPreviewMessage">
       <div className="discordPreviewAvatar">L</div>
       <div><b>LunovaBot</b><small> BOT</small>
        {key==="giveaways"&&<div className="discordEmbed"><strong>🎉 Giveaway</strong><p>Gewinn: Beispielpreis</p><p>Reagiere mit 🎉, um teilzunehmen!</p><span>Teilnehmer: 12</span></div>}
        {key==="music"&&<div className="discordEmbed"><strong>🎶 LunovaBot Musikplayer</strong><p>Jetzt läuft: <b>Beispiel-Song – Beispiel-Interpret</b></p><p>🔊 Lautstärke: {value.defaultVolume??70}% · Warteschlange: 3 Titel</p><div className="discordFakeSelect"><span>⏮ Zurück</span><span>⏸ Pause</span><span>⏭ Skip</span><span>⏹ Stop</span></div><span>Steuerung über /play, /pause, /resume, /skip, /queue und weitere Befehle</span></div>}
        {key==="voiceMaster"&&<div className="discordEmbed"><strong>🔊 Temporärer Sprachraum</strong><p>Wenn ein Mitglied den Erstellen-Kanal betritt, erstellt LunovaBot automatisch einen eigenen Sprachkanal.</p><span>Raumname: {(value.nameTemplate||"Raum von {username}").replaceAll("{username}","Alex")} · Nutzerlimit: {value.userLimit??0}</span></div>}
        {key==="welcome"&&<div className="discordEmbed" style={{borderLeftColor:value.color||"#22d3ee"}}>{value.title&&<strong>{value.title}</strong>}<p>{(value.message||"Willkommen {user} auf {server}!").replaceAll("{user}","@NeuesMitglied").replaceAll("{username}","NeuesMitglied").replaceAll("{server}","Dein Discord-Server")}</p></div>}
        {key==="autorole"&&<div className="discordEmbed"><strong>👋 Mitglied beigetreten</strong><p>Alex ist dem Server beigetreten.</p><span>Automatisch zugewiesene Rolle: {roles.find(r=>r.id===value.roleId)?.name||"Ausgewählte Rolle"}</span></div>}
        {key==="rolePrefix"&&<div className="discordEmbed"><strong>🏷️ Rollen-Präfix</strong><p>Server-Spitzname: <b>{(value.mappings||[])[0]?.prefix||"Member"} | Alex</b></p><span>Das Präfix richtet sich nach der zugewiesenen Rolle.</span></div>}
        {key==="selfroles"&&<div className="discordEmbed"><strong>{value.panelTitle||"Deine Rollen"}</strong><p>{value.panelDescription||"Wähle die Rollen aus, die du haben möchtest."}</p><div className="discordFakeSelect">{(value.roles||[]).map((r:any)=><span key={typeof r==="string"?r:r.id}>{typeof r==="string"?(roles.find(x=>x.id===r)?.name||"Rolle"):r.label||roles.find(x=>x.id===r.id)?.name||"Rolle"}</span>)}{!(value.roles||[]).length&&<span>Rollen-Auswahl</span>}</div></div>}
        {key==="aiChat"&&<div className="discordEmbed"><strong>💬 KI-Chat</strong><p><b>Alex:</b> /ki Wie funktioniert dieser Server?</p><p><b>LunovaBot:</b> Willkommen! Ich helfe dir gerne mit Fragen rund um den Server.</p><span>Beispiel einer Unterhaltung mit LunovaBot</span></div>}
        {key==="automod"&&<div className="discordEmbed" style={{borderLeftColor:"#ed4245"}}><strong>🛡️ Moderationshinweis</strong><p>Eine Nachricht wurde durch die KI-Moderation als problematisch erkannt.</p><span>Aktion: {value.action==="delete"?"Nachricht gelöscht":"Nachricht gelöscht und Mitglied gewarnt"} · Log-Kanal wird verwendet, falls ausgewählt</span></div>}
        {key==="antiSpam"&&<div className="discordEmbed" style={{borderLeftColor:"#ed4245"}}><strong>⚠️ Anti-Spam</strong><p>Bitte sende Nachrichten langsamer. Spam wurde erkannt.</p><span>Grenze: {value.maxMessages??5} Nachrichten in {value.intervalSeconds??6} Sekunden · Aktion: {value.action==="delete"?"Nachricht gelöscht":"Gelöscht und gewarnt"}</span></div>}
        {key==="antiLinks"&&<div className="discordEmbed" style={{borderLeftColor:"#ed4245"}}><strong>🔗 Link nicht erlaubt</strong><p>Dieser Link ist auf diesem Server nicht freigegeben.</p><span>Erlaubte Domains: {(value.allowedDomains||[]).join(", ")||"Noch keine festgelegt"} · Aktion: {value.action==="delete"?"Link gelöscht":"Gelöscht und gewarnt"}</span></div>}
        {key==="logs"&&<div className="discordEmbed"><strong>📋 Server-Log</strong><p>**Nachricht gelöscht** in #allgemein</p><span>Mitglied: Alex · Ereigniszeit: gerade eben</span><p>Die aktivierten Ereignisse werden hier protokolliert.</p></div>}
       </div>
      </div>
     </div>
    </section>
    {key==="music"&&<section className="music-dashboard">
     <div className="music-dashboard-head"><div><h2><Radio size={19}/> Live Music Player</h2><p>Die Wiedergabe und Warteschlange aktualisieren sich automatisch.</p></div><span className={musicState?.active?"music-live-badge":"music-idle-badge"}>{musicState?.active?(musicState.paused?"PAUSIERT":"LIVE"):"NICHT AKTIV"}</span></div>
     {musicError&&<div className="ticket-alert ticket-alert-error">{musicError}</div>}
     <div className="music-dashboard-grid">
      <div className="music-video-panel">
       <div className="music-video-frame">
        {youtubeVideoId?<iframe title={currentSong?.title||"Musikvideo"} src={"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(youtubeVideoId)} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:
         currentSong?.source==="soundcloud"&&currentSong?.url?<iframe title={currentSong.title||"SoundCloud Player"} src={"https://w.soundcloud.com/player/?url="+encodeURIComponent(currentSong.url)+"&auto_play=false&visual=true"} allow="autoplay" />:
         currentSong?.thumbnail?<a href={currentSong.url||"#"} target="_blank" rel="noreferrer"><img src={currentSong.thumbnail} alt="Musikcover"/></a>:
         <div className="music-video-empty"><Music size={42}/><strong>Noch kein Musikvideo</strong><span>Starte einen Song mit /play in Discord.</span></div>}
       </div>
       <div className="music-now-playing"><div><small>JETZT LÄUFT</small><h3>{currentSong?.title||"Aktuell kein Song"}</h3><p>{currentSong?.artist||"LunovaBot wartet auf deine Musikanfrage."}</p></div>{currentSong?.url&&<a href={currentSong.url} target="_blank" rel="noreferrer" aria-label="Song öffnen"><ExternalLink size={17}/></a>}</div>
       {currentSong&&<div className="music-requester"><span>Vorgeschlagen von</span><strong>{currentSong.requester?.name||"Unbekannt"}</strong>{currentSong.duration&&<small>{currentSong.duration}</small>}</div>}
       <div className="music-player-foot"><span>{musicState?.voiceChannel?"🔊 "+musicState.voiceChannel:"Kein Sprachkanal verbunden"}</span><span>{musicState?.volume??0}% Lautstärke</span></div>
      </div>
      <aside className="music-queue-panel"><div className="music-queue-head"><div><h3><ListMusic size={18}/> Warteschlange</h3><p>{musicState?.upcoming?.length||0} Titel warten</p></div><span>REIHENFOLGE</span></div>
       {!musicState?.upcoming?.length?<div className="music-queue-empty">Die Warteschlange ist leer. Füge mit <b>/play</b> einen Titel hinzu.</div>:
        <div className="music-queue-list">{musicState.upcoming.map((song:any,index:number)=><article className="music-queue-item" key={song.url||song.title+"-"+index}>
         <span className="music-queue-number">{String(index+1).padStart(2,"0")}</span>
         {song.thumbnail?<img src={song.thumbnail} alt="" loading="lazy"/>:<span className="music-queue-cover"><Music size={16}/></span>}
         <div className="music-queue-song"><strong>{song.title}</strong><small>{song.artist}</small><small className="music-queue-requester">Vorgeschlagen von: {song.requester?.name||"Unbekannt"}</small></div>
         <span className="music-queue-duration">{song.duration}</span>
        </article>)}</div>}
       <div className="music-queue-note">Die Warteschlange wird alle 5 Sekunden aktualisiert.</div>
      </aside>
     </div>
    </section>}
    <div className="ticket-editor-actions"><button className="ticket-button ticket-button-primary" disabled={saving} onClick={save}><Save size={16}/>{saving?"Speichert …":"Änderungen speichern"}</button></div>
   </section>
  </>}
 </main>;
}
