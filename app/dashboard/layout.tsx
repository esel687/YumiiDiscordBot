import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Dashboard",
  description: "Verwalte deine Discord-Server und konfiguriere die LunovaBot-Module.",
  openGraph: { title: "LunovaBot Dashboard", description: "Verwalte Discord-Server und richte LunovaBot-Module ein." },
};
export default function DashboardLayout({ children }: { children: React.ReactNode }) { return children; }
