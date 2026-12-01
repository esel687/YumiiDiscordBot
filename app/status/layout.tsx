import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Bot-Status",
  description: "Prüfe, ob der LunovaBot-Discord-Bot aktuell erreichbar ist.",
  openGraph: { title: "LunovaBot Status", description: "Aktuelle Erreichbarkeit des LunovaBot-Dienstes." },
};
export default function StatusLayout({ children }: { children: React.ReactNode }) { return children; }
