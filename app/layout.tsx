import type { Metadata } from "next";
import "./globals.css";
import SiteChrome from "../components/SiteChrome";

export const metadata: Metadata = {
  metadataBase: new URL("https://moon-bot.vercel.app"),
  title: {
    default: "MoonBot – Discord-Bot für deine Community",
    template: "%s | MoonBot",
  },
  description: "MoonBot unterstützt dich bei Moderation, Tickets, Rollen und der Verwaltung deiner Discord-Community.",
  openGraph: {
    type: "website",
    siteName: "MoonBot",
    title: "MoonBot – Discord-Bot für deine Community",
    description: "Moderation, Tickets, Rollen und Community-Verwaltung für deinen Discord-Server.",
    url: "https://moon-bot.vercel.app",
  },
  twitter: {
    card: "summary",
    title: "MoonBot – Discord-Bot für deine Community",
    description: "Moderation, Tickets, Rollen und Community-Verwaltung für deinen Discord-Server.",
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="de"><body><SiteChrome>{children}</SiteChrome></body></html>;
}
