"use client";

import { useEffect, useMemo, useState } from "react";
import { Disc3, ListMusic, Pause, Play, SkipForward, Volume2, Music2, ExternalLink, LoaderCircle, AlertCircle } from "lucide-react";

type Song = {
  title: string; artist: string; url: string | null; thumbnail: string | null;
  duration: string; requester: { id: string; name: string; avatar: string | null } | null;
};
type MusicState = { enabled?: boolean; active?: boolean; paused?: boolean; volume?: number; voiceChannel?: string | null; current?: Song | null; upcoming?: Song[] };

function youtubeId(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
    if (url.hostname.endsWith("youtube.com")) {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      const bits = url.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live"].includes(bits[0])) return bits[1] || null;
    }
  } catch {}
  return null;
}

export default function MusicActivity({ clientId }: { clientId: string }) {
  const [status, setStatus] = useState("Verbinde mit Discord …");
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [guildId, setGuildId] = useState("");
  const [userId, setUserId] = useState("");
  const [music, setMusic] = useState<MusicState | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    async function connect() {
      if (!clientId) throw new Error("Die Discord-Anwendungs-ID ist auf dem Server noch nicht konfiguriert.");
      const { DiscordSDK } = await import("@discord/embedded-app-sdk");
      const sdk = new DiscordSDK(clientId);
      await sdk.ready();
      const { code } = await sdk.commands.authorize({
        client_id: clientId, response_type: "code", state: "", prompt: "none", scope: ["identify"]
      });
      const exchange = await fetch("/api/activity/token", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
      });
      const exchangeData = await exchange.json().catch(() => ({}));
      if (!exchange.ok || !exchangeData.access_token) throw new Error(exchangeData.error || "Discord-Anmeldung fehlgeschlagen.");
      const auth = await sdk.commands.authenticate({ access_token: exchangeData.access_token });
      if (!auth?.user?.id) throw new Error("Discord konnte dein Konto nicht bestätigen.");
      const currentGuild = sdk.guildId;
      if (!currentGuild) throw new Error("Starte die Aktivität in einem Discord-Server-Sprachkanal.");
      if (!alive) return;
      setToken(exchangeData.access_token);
      setGuildId(currentGuild);
      setUserId(auth.user.id);
      setReady(true);
      setStatus("Mit Discord verbunden");
    }
    connect().catch(e => { if (alive) { setError(e?.message || "Verbindung fehlgeschlagen."); setStatus("Verbindung fehlgeschlagen"); } });
    return () => { alive = false; };
  }, [clientId]);

  useEffect(() => {
    if (!ready || !token || !guildId) return;
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/activity/music?guildId=" + encodeURIComponent(guildId), {
          headers: { Authorization: "Bearer " + token }, cache: "no-store"
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Musikstatus nicht verfügbar.");
        if (active) { setMusic(data); setError(""); }
      } catch (e: any) { if (active) setError(e.message || "Musikstatus konnte nicht geladen werden."); }
    };
    load();
    const timer = window.setInterval(load, 4000);
    return () => { active = false; window.clearInterval(timer); };
  }, [ready, token, guildId]);

  async function control(action: "pause" | "resume" | "skip") {
    if (!token || !guildId || busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/activity/music?guildId=" + encodeURIComponent(guildId), {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Aktion konnte nicht ausgeführt werden.");
      setMusic(data);
    } catch (e: any) { setError(e.message || "Aktion fehlgeschlagen."); }
    finally { setBusy(false); }
  }

  const current = music?.current || null;
  const videoId = useMemo(() => youtubeId(current?.url), [current?.url]);
  const upcoming = music?.upcoming || [];

  return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 18% 0%,#34205f 0%,#171329 42%,#0b0b13 100%)",color:"#f8f7ff",padding:"clamp(14px,3vw,34px)",fontFamily:"Inter,system-ui,sans-serif"}}>
    <div style={{maxWidth:1440,margin:"0 auto"}}>
      <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,marginBottom:24}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}><div style={{width:44,height:44,borderRadius:14,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#a855f7,#ec4899)",boxShadow:"0 8px 30px #a855f755"}}><Disc3 size={25}/></div><div><div style={{fontWeight:850,fontSize:21,letterSpacing:".02em"}}>Lunova<span style={{color:"#d8a4ff"}}>Bot</span> Music</div><div style={{fontSize:12,color:"#aaa4c5"}}>Discord Activity · gemeinsamer Musikplayer</div></div></div>
        <div style={{fontSize:12,color:"#c4b5fd",background:"#ffffff10",border:"1px solid #ffffff20",borderRadius:999,padding:"8px 12px"}}>{status}</div>
      </header>
      <div style={{display:"grid",gridTemplateColumns:"minmax(0,1.8fr) minmax(280px,0.9fr)",gap:18,alignItems:"stretch"}}>
        <section style={{background:"#ffffff0b",border:"1px solid #ffffff18",borderRadius:22,padding:18,boxShadow:"0 20px 60px #0005",minWidth:0}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><div style={{fontWeight:750,fontSize:16}}>Jetzt läuft</div><div style={{fontSize:12,color:"#a9a2c2"}}>{music?.voiceChannel || "Kein Sprachkanal"}</div></div>
          <div style={{width:"100%",aspectRatio:"16 / 9",background:"linear-gradient(135deg,#21183c,#11111d)",borderRadius:16,overflow:"hidden",display:"grid",placeItems:"center",border:"1px solid #ffffff18"}}>
            {videoId ? <iframe title="Musikvideo" src={"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(videoId)+"?autoplay=1&rel=0"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{width:"100%",height:"100%",border:0}}/> :
              current?.thumbnail ? <div style={{position:"relative",width:"100%",height:"100%",display:"grid",placeItems:"center"}}><img src={current.thumbnail} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",opacity:.34,filter:"blur(10px)"}}/><img src={current.thumbnail} alt="Musik-Cover" style={{position:"relative",maxWidth:"70%",maxHeight:"80%",objectFit:"contain",borderRadius:12,boxShadow:"0 12px 50px #0008"}}/></div> :
              <div style={{textAlign:"center",color:"#b9afd5",padding:24}}><Music2 size={54} style={{opacity:.7,marginBottom:12}}/><div style={{fontWeight:700,fontSize:18}}>Dein Musikvideo erscheint hier</div><div style={{fontSize:13,marginTop:6,color:"#8e87a9"}}>Starte einen Titel mit /play in deinem Sprachkanal</div></div>}
          </div>
          <div style={{display:"flex",gap:14,alignItems:"center",marginTop:18,minWidth:0}}>
            {current?.thumbnail && <img src={current.thumbnail} alt="" style={{width:62,height:62,borderRadius:12,objectFit:"cover",flexShrink:0}}/>}
            <div style={{minWidth:0,flex:1}}><div style={{fontSize:18,fontWeight:800,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{current?.title || "Noch kein Titel"}</div><div style={{fontSize:13,color:"#aaa4c5",marginTop:4}}>{current?.artist || "LunovaBot wartet auf Musik"}</div><div style={{fontSize:12,color:"#817a9c",marginTop:5}}>Vorgeschlagen von: {current?.requester?.name || "–"}</div></div>
            {current?.url && <a href={current.url} target="_blank" rel="noreferrer" aria-label="Quelle öffnen" style={{color:"#c4b5fd"}}><ExternalLink size={18}/></a>}
          </div>
          <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:14,marginTop:20}}>
            <button disabled={!ready||busy||!current} onClick={()=>control("pause")} aria-label="Pause" style={controlStyle}><Pause size={19}/></button>
            <button disabled={!ready||busy||!current} onClick={()=>control(music?.paused?"resume":"pause")} aria-label={music?.paused?"Fortsetzen":"Pausieren"} style={{...controlStyle,width:54,height:54,background:"linear-gradient(135deg,#a855f7,#db4ca7)",border:0}}>{music?.paused?<Play size={22}/>:<Pause size={22}/>}</button>
            <button disabled={!ready||busy||!current} onClick={()=>control("skip")} aria-label="Überspringen" style={controlStyle}><SkipForward size={19}/></button>
            <div style={{display:"flex",alignItems:"center",gap:7,color:"#aaa4c5",fontSize:12,marginLeft:8}}><Volume2 size={17}/>{music?.volume ?? 0}%</div>
          </div>
        </section>
        <aside style={{background:"#ffffff0b",border:"1px solid #ffffff18",borderRadius:22,padding:18,boxShadow:"0 20px 60px #0005",minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}><div style={{display:"flex",alignItems:"center",gap:9,fontWeight:800,fontSize:16}}><ListMusic size={19} color="#c4b5fd"/> Warteschlange</div><span style={{fontSize:12,color:"#a9a2c2"}}>{upcoming.length} Titel</span></div>
          <div style={{display:"flex",flexDirection:"column",gap:9,maxHeight:530,overflowY:"auto"}}>
            {upcoming.length ? upcoming.map((song,index)=><div key={song.url||song.title+index} style={{display:"flex",gap:10,alignItems:"center",padding:10,borderRadius:13,background:"#ffffff09",border:"1px solid #ffffff0d"}}>
              <div style={{width:24,color:"#b9a5df",fontSize:13,fontWeight:800,textAlign:"center",flexShrink:0}}>{index+1}</div>
              {song.thumbnail ? <img src={song.thumbnail} alt="" style={{width:44,height:44,borderRadius:9,objectFit:"cover",flexShrink:0}}/> : <div style={{width:44,height:44,borderRadius:9,background:"#ffffff12",display:"grid",placeItems:"center"}}><Music2 size={18}/></div>}
              <div style={{minWidth:0,flex:1}}><div style={{fontWeight:700,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{song.title}</div><div style={{fontSize:11,color:"#aaa4c5",marginTop:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{song.artist}</div><div style={{fontSize:11,color:"#827b9c",marginTop:3}}>Von {song.requester?.name || "Unbekannt"}</div></div>
              <span style={{fontSize:10,color:"#aaa4c5"}}>{song.duration}</span>
            </div>) : <div style={{textAlign:"center",padding:"46px 12px",color:"#8f88a8"}}><ListMusic size={36} style={{margin:"0 auto 12px",opacity:.55}}/><div style={{fontWeight:650,color:"#c7c0d8"}}>Noch nichts in der Warteschlange</div><div style={{fontSize:12,marginTop:6}}>Nutze /play, um Titel hinzuzufügen.</div></div>}
          </div>
        </aside>
      </div>
      {error && <div role="alert" style={{display:"flex",alignItems:"center",gap:8,marginTop:16,padding:12,borderRadius:12,background:"#7f1d1d55",border:"1px solid #f8717180",color:"#fecaca",fontSize:13}}><AlertCircle size={17}/>{error}</div>}
      {!ready && !error && <div style={{display:"flex",justifyContent:"center",gap:8,alignItems:"center",padding:22,color:"#b9afd5"}}><LoaderCircle size={17} className="animate-spin"/> Discord wird verbunden …</div>}
      <div style={{fontSize:11,color:"#77718e",textAlign:"center",marginTop:18}}>Videoqualität hängt von der verfügbaren Quelle und Discord ab. Das Playerfenster ist im 16:9-Format.</div>
    </div>
    <style jsx>{`@media(max-width:760px){main>div>div{grid-template-columns:1fr!important}}button:disabled{opacity:.35;cursor:not-allowed}button{cursor:pointer;transition:transform .15s,filter .15s}button:not(:disabled):hover{filter:brightness(1.15);transform:translateY(-1px)}`}</style>
  </main>;
}

const controlStyle: React.CSSProperties = { width:44, height:44, borderRadius:999, display:"grid", placeItems:"center", color:"#fff", background:"#ffffff14", border:"1px solid #ffffff25" };
