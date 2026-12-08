import MusicActivity from "./MusicActivity";

export const dynamic = "force-dynamic";

export default function ActivityPage() {
  const clientId = process.env.DISCORD_CLIENT_ID || "";
  return <MusicActivity clientId={clientId} />;
}
