import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Dashboard",
  description: "Verwalte deine Discord-Server und konfiguriere die MoonBot-Module.",
  openGraph: { title: "MoonBot Dashboard", description: "Verwalte Discord-Server und richte MoonBot-Module ein." },
};
export default function DashboardLayout({ children }: { children: React.ReactNode }) { return children; }
