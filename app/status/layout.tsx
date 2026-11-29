import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Bot-Status",
  description: "Prüfe, ob der MoonBot-Discord-Bot aktuell erreichbar ist.",
  openGraph: { title: "MoonBot Status", description: "Aktuelle Erreichbarkeit des MoonBot-Dienstes." },
};
export default function StatusLayout({ children }: { children: React.ReactNode }) { return children; }
