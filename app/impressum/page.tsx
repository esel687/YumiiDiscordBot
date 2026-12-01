import Link from "next/link";

export const metadata = { title: "Impressum | LunovaBot", description: "Anbieterkennzeichnung, Kontakt, Zustellungsbevollmächtigter und rechtliche Hinweise zum LunovaBot-Projekt." };

export default function Impressum() {
  return (
    <main style={{ minHeight: "100vh", background: "#080d18", color: "#f8fafc", padding: "44px 20px", fontFamily: "Arial, sans-serif" }}>
      <article style={{ maxWidth: 760, margin: "0 auto", padding: 32, background: "#101a2b", border: "1px solid #26364d", borderRadius: 18 }}>
        <Link href="/" style={{ color: "#67e8f9", textDecoration: "none" }}>← Zurück zu LunovaBot</Link>
        <h1 style={{ fontSize: 34, margin: "28px 0 12px" }}>Impressum</h1>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Angaben gemäß § 5 DDG</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          Betreiber der Website und des Discord-Bots LunovaBot:
          <br />
          Yumii
          <br />
          <br />
          c/o Phillip Fräßdorf
          <br />
          Hugo-Heimann-Straße 1B
          <br />
          12353, Berlin
          <br />
          Deutschland
        </p>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Kontakt</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          E-Mail: <a href="mailto:phillip.fraessdorf@icloud.com" style={{ color: "#67e8f9" }}>phillip.fraessdorf@icloud.com</a>
        </p>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Zustellungsbevollmächtigter</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          Phillip Fräßdorf
          <br />
          <br />
          Die Zustellungsbevollmächtigung beschränkt sich auf die Entgegennahme und Weiterleitung von Schriftstücken. Betreiber und Verantwortlicher für LunovaBot bleibt der oben genannte Anbieter.
        </p>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Haftung für Inhalte</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          Für die eigenen Inhalte dieser Website ist der Betreiber nach den allgemeinen gesetzlichen Vorschriften verantwortlich.
        </p>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Haftung für Links</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          Diese Website kann Links zu externen Webseiten Dritter enthalten. Auf deren Inhalte hat der Betreiber keinen Einfluss.
        </p>

        <h2 style={{ fontSize: 19, marginTop: 28 }}>Hinweis zu Discord</h2>
        <p style={{ lineHeight: 1.9, color: "#cbd5e1" }}>
          LunovaBot ist ein eigenständiges Projekt und steht in keiner offiziellen Verbindung zu Discord Inc. LunovaBot wird weder von Discord betrieben noch offiziell unterstützt.
        </p>
      </article>
    </main>
  );
}
