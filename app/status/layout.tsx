import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Systemstatus | MoonBot",
  description: "Prüfe den aktuellen Erreichbarkeitsstatus des MoonBot-Discord-Bots und den Zeitpunkt der letzten Statusprüfung."
};

export default function StatusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
