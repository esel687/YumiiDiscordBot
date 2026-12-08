# LunovaBot Musikmodul

Das Musikmodul nutzt Lavalink v4 für die Audio-Wiedergabe. Der Discord-Bot allein ist kein Audio-Server; für Voice-Playback muss ein erreichbarer Lavalink-Knoten betrieben und in der Bot-Hosting-Umgebung konfiguriert werden.

## Umgebungsvariablen

- `LAVALINK_HOST`: Hostname des Lavalink-Knotens
- `LAVALINK_PORT`: Port (Standard: `2333`)
- `LAVALINK_PASSWORD`: Passwort/Authorization des Knotens
- `LAVALINK_SECURE`: `true`, wenn TLS/WSS verwendet wird, sonst `false`
- `LAVALINK_NODE_ID`: frei wählbarer Knotenname

Die Werte gehören in die private Environment-Konfiguration des Bot-Hostings, nicht in GitHub oder Vercel.

## Befehle

`/play`, `/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/volume`, `/loop`, `/shuffle`, `/nowplaying` und `/leave`.

## Quellen

Die Suchfunktion nutzt standardmäßig die von der Lavalink-Installation unterstützte YouTube-Music-Suche. Weitere Anbieter oder Linktypen funktionieren nur, wenn der Lavalink-Knoten passende, zulässige Source-Plugins installiert und konfiguriert hat. Spotify- und Deezer-Links können je nach Plugin als Metadaten-/Suchreferenz verarbeitet werden; ihre offiziellen APIs stellen nicht automatisch einen Stream bereit, der in Discord weitergesendet werden darf. Das Modul umgeht keine Bezahlschranken oder Nutzungsbeschränkungen.
