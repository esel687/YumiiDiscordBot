import Link from "next/link";

export const metadata = { title: "Changelog | LunovaBot", description: "Alle Neuigkeiten, Verbesserungen, Fehlerbehebungen und neuen Funktionen von LunovaBot im Überblick." };
import { ArrowLeft, CheckCircle2, Globe2, LayoutDashboard, Smartphone, UserRound, Wrench, ShieldCheck, Headphones } from "lucide-react";

const updates = [
  {
    date: "8. Dezember 2026",
    title: "Neues Musikmodul",
    tag: "Neue Funktion",
    icon: Headphones,
    items: [
      "Ein eigenständiges Musikmodul mit eigener Dashboard-Seite wurde ergänzt.",
      "Neue Slash-Commands: /play, /pause, /resume, /skip, /stop, /queue, /volume, /loop, /shuffle, /nowplaying und /leave.",
      "Der Player nutzt einen Lavalink-Musikserver; dessen Zugangsdaten werden sicher beim Bot-Hosting hinterlegt.",
      "DJ-Rolle, Standardlautstärke und Warteschlangenlimit lassen sich pro Discord-Server einstellen."
    ]
  },
  {
    date: "1. Dezember 2026",
    title: "LunovaBot – neues Branding",
    tag: "Update",
    icon: Wrench,
    items: [
      "Die Website trägt jetzt überall den Namen LunovaBot.",
      "Seitentitel, Beschriftungen und Website-Texte wurden an den neuen Namen angepasst."
    ]
  },
  {
    date: "30. November 2026",
    title: "Zentrales Log-Modul veröffentlicht",
    tag: "Neue Funktion",
    icon: ShieldCheck,
    items: [
      "Ein zentrales Logs-Modul wurde in die Servernavigation aufgenommen.",
      "Für das Modul gibt es jetzt eine eigene Konfigurationsseite.",
      "Die Moduleinstellungen werden gespeichert.",
      "Moderationsaktionen und Serverereignisse können zentral protokolliert werden."
    ]
  },
  {
    date: "30. November 2026",
    title: "Mobile Darstellung verbessert",
    tag: "Verbesserung",
    icon: Smartphone,
    items: [
      "Das Layout der mobilen Startseite wurde korrigiert und überarbeitet.",
      "Die kompakte Discord-Anmeldung auf Smartphones wurde barriereärmer beschriftet."
    ]
  },
  {
    date: "29. November 2026",
    title: "Navigation und Seitenlayout bereinigt",
    tag: "Fehlerbehebung",
    icon: LayoutDashboard,
    items: [
      "Doppelte Navigationsleisten und Footer auf mehreren Seiten wurden entfernt.",
      "Eine doppelte Navigation auf der Statusseite wurde beseitigt.",
      "Der orangefarbene Hinweis auf der Datenschutzseite wurde entfernt.",
      "Seitentitel und Seitenbeschreibungen werden für die Unterseiten gezielter gesetzt."
    ]
  },

  {
    date: "22. November 2026",
    title: "Sicherheitsmenü erweitert",
    tag: "Neue Funktionen",
    icon: ShieldCheck,
    items: [
      "Das Menü heißt jetzt Sicherheit und enthält das Ticketsystem sowie KI-Auto-Mod, Anti Spam und Anti Links.",
      "Giveaways können als eigenes Modul aktiviert und mit /moonbot giveaway gestartet werden."
    ]
  },
  {
    date: "22. November 2026",
    title: "Temp Voice & öffentliche Statusseite",
    tag: "Neue Funktion",
    icon: LayoutDashboard,
    items: [
      "Das Voice-Master-Modul wird im Dashboard jetzt als Temp Voice bezeichnet. Es erstellt persönliche Sprachkanäle automatisch, wenn Mitglieder den eingerichteten Startkanal betreten.",
      "Eine öffentliche Statusseite zeigt an, ob LunovaBot erreichbar ist."
    ]
  },
  {
    date: "22. November 2026",
    title: "Navigation verbessert",
    tag: "Verbesserung",
    icon: LayoutDashboard,
    items: [
      "Der Changelog ist jetzt direkt über einen eigenen Button in der oberen Navigation erreichbar.",
      "Nicht angemeldete Besucher sehen keinen Dashboard-Button mehr; der Dashboard-Zugang bleibt nach dem Discord-Login verfügbar."
    ]
  },
  {
    date: "22. November 2026",
    title: "Website & Dashboard verbessert",
    tag: "Verbesserung",
    icon: LayoutDashboard,
    items: [
      "Die Website passt sich jetzt besser an PC, Laptop, iPad, Tablet und Smartphone an.",
      "Server, auf denen LunovaBot bereits installiert ist, werden getrennt von Servern angezeigt, zu denen du den Bot hinzufügen kannst.",
      "Das Profilmenü bietet eine Abmeldebestätigung. Nach dem Abmelden geht es zurück zur Startseite.",
      "Dein Discord-Anzeigename und Profilbild werden im Konto-Menü verwendet."
    ]
  },
  {
    date: "22. November 2026",
    title: "Mehrsprachigkeit erweitert",
    tag: "Neue Funktion",
    icon: Globe2,
    items: [
      "Die Sprache der Website lässt sich über die Sprachauswahl ändern.",
      "Die Sprachauswahl zeigt Flaggen und bietet eine Suche nach Sprachen.",
      "Die Übersetzung wird über DeepL bereitgestellt, sofern der Dienst korrekt eingerichtet ist."
    ]
  },
  {
    date: "22. November 2026",
    title: "Bedienung und Fehlerseiten",
    tag: "Verbesserung",
    icon: Wrench,
    items: [
      "Die Navigation und Bedienelemente wurden für Touch-Geräte angepasst.",
      "Bei nicht gefundenen Seiten erscheint eine eigene 404-Seite.",
      "Bei unerwarteten Seitenfehlern kannst du den erneuten Ladeversuch starten oder zur Startseite wechseln."
    ]
  },
  {
    date: "22. November 2026",
    title: "Konto-Menü vereinheitlicht",
    tag: "Verbesserung",
    icon: UserRound,
    items: [
      "Das Profilbild öffnet ein Menü mit Abmeldeoption und Sicherheitsabfrage.",
      "Die Kontoanzeige wurde auf Startseite und Serververwaltung vereinheitlicht."
    ]
  }
];

export default function ChangelogPage() {
  return (
    <main className="changelogShell">
      <section className="changelogHero">
        <div className="changelogEyebrow"><Smartphone size={15}/> LUNOVABOT UPDATES</div>
        <h1>Was gibt’s Neues?</h1>
        <p>Hier findest du wichtige Änderungen und neue Funktionen, die für dich als Nutzer relevant sind.</p>
      </section>
      <section className="changelogTimeline" aria-label="Änderungsverlauf">
        {updates.map((update,index)=>{
          const Icon=update.icon;
          return <article className="changelogEntry" key={update.title}>
            <div className="changelogRail"><span><Icon size={18}/></span>{index!==updates.length-1&&<i/>}</div>
            <div className="changelogCard">
              <div className="changelogMeta"><time>{update.date}</time><span>{update.tag}</span></div>
              <h2>{update.title}</h2>
              <ul>{update.items.map(item=><li key={item}><CheckCircle2 size={15}/><span>{item}</span></li>)}</ul>
            </div>
          </article>;
        })}
      </section>
    </main>
  );
}
