import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard | MoonBot",
  description: "Verwalte deine Discord-Server mit MoonBot: Module, Moderation, Tickets, Giveaways und Servereinstellungen an einem Ort."
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
