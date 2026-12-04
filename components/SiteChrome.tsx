"use client";
import { useEffect, useState } from "react";
import { ArrowRight, LockKeyhole, Menu, X } from "lucide-react";
import AccountMenu from "./AccountMenu";
import LanguageTools from "./LanguageTools";

type User = { id: string; username: string; global_name: string | null; avatar: string | null };

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" }).then(response => response.json())
      .then(data => setUser(data.user ?? null)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  return <>
    <header className="publicNav">
      <a className="brand" href="/"><span className="brandIcon"><img src="/moonbot-logo.svg" alt="LunovaBot Logo" /></span><span>Lunova<span className="accent">Bot</span></span></a>
      <button className="publicMenuToggle" type="button" aria-label={navOpen ? "Menü schließen" : "Menü öffnen"} aria-expanded={navOpen} aria-controls="public-main-menu" onClick={() => setNavOpen(value => !value)}>{navOpen ? <X size={21} /> : <Menu size={21} />}</button>
      <nav id="public-main-menu" className={navOpen ? "publicMenu isOpen" : "publicMenu"} aria-label="Hauptnavigation">
        <a className="publicNavButton" href="/#features" onClick={() => setNavOpen(false)}>Funktionen</a>
        <a className="publicNavButton" href="/#about" onClick={() => setNavOpen(false)}>Über LunovaBot</a>
        <a className="publicNavButton" href="/changelog" onClick={() => setNavOpen(false)}>Changelog</a>
        <a className="publicNavButton" href="/status" onClick={() => setNavOpen(false)}>Status</a>
        <a className="publicNavButton" href="/support" onClick={() => setNavOpen(false)}>Support</a>
        <a className="publicNavButton bugReportNav" href="/bug-report" onClick={() => setNavOpen(false)}>Bug Report</a>
      </nav>
      <div className="publicActions"><LanguageTools />
        {loading ? <span>Lädt …</span> : user ? <><AccountMenu userId={user.id} username={user.username} displayName={user.global_name} avatar={user.avatar} /><a className="login" href="/dashboard">Dashboard <ArrowRight size={15} /></a></> : <a className="login" href="/api/auth/discord" aria-label="Mit Discord anmelden" title="Mit Discord anmelden"><LockKeyhole size={15} /> Discord Login</a>}
      </div>
    </header>
    {children}
    <footer className="publicFooter siteFooter"><b>LunovaBot</b><span>Einfach verwalten. Gemeinsam besser.</span><a href="/changelog">Changelog</a><a href="/bug-report">Bug Report</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer>
  </>;
}
