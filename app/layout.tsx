import type { Metadata } from "next";
import "./globals.css";
import SiteChrome from "../components/SiteChrome";

export const metadata: Metadata = {
  metadataBase: new URL("https://moon-bot.vercel.app"),
  title: {
    default: "LunovaBot – Discord-Bot für deine Community",
    template: "%s | LunovaBot",
  },
  description: "LunovaBot unterstützt dich bei Moderation, Tickets, Rollen und der Verwaltung deiner Discord-Community.",
  icons: {
    icon: "/moonbot-logo.svg",
    shortcut: "/moonbot-logo.svg",
    apple: "/moonbot-logo.svg",
  },
  openGraph: {
    type: "website",
    siteName: "LunovaBot",
    title: "LunovaBot – Discord-Bot für deine Community",
    description: "Moderation, Tickets, Rollen und Community-Verwaltung für deinen Discord-Server.",
    url: "https://moon-bot.vercel.app",
  },
  twitter: {
    card: "summary",
    title: "LunovaBot – Discord-Bot für deine Community",
    description: "Moderation, Tickets, Rollen und Community-Verwaltung für deinen Discord-Server.",
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="de"><body><SiteChrome>{children}</SiteChrome></body></html>;
}
