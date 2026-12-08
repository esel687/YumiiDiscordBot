const { LavalinkManager } = require("lavalink-client");
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { getGuildSettings } = require("./config-store");
const COLOR = 0x8b5cf6;
let manager = null;
const failedGuilds = new Set();
const commands = [
  new SlashCommandBuilder().setName("play").setDescription("Spielt einen Titel oder fügt ihn zur Warteschlange hinzu").addStringOption(o=>o.setName("suche").setDescription("Titel oder unterstützter Musik-Link").setRequired(true).setMaxLength(500)).toJSON(),
  new SlashCommandBuilder().setName("pause").setDescription("Pausiert die aktuelle Wiedergabe").toJSON(),
  new SlashCommandBuilder().setName("resume").setDescription("Setzt die Wiedergabe fort").toJSON(),
  new SlashCommandBuilder().setName("skip").setDescription("Überspringt den aktuellen Titel").toJSON(),
  new SlashCommandBuilder().setName("stop").setDescription("Stoppt die Wiedergabe und leert die Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("queue").setDescription("Zeigt die Musik-Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("volume").setDescription("Stellt die Lautstärke ein").addIntegerOption(o=>o.setName("wert").setDescription("Lautstärke in Prozent (1–100)").setRequired(true).setMinValue(1).setMaxValue(100)).toJSON(),
  new SlashCommandBuilder().setName("loop").setDescription("Stellt die Wiederholung ein").addStringOption(o=>o.setName("modus").setDescription("Wiederholungsmodus").setRequired(true).addChoices({name:"Aus",value:"off"},{name:"Titel",value:"track"},{name:"Warteschlange",value:"queue"})).toJSON(),
  new SlashCommandBuilder().setName("shuffle").setDescription("Mischt die Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("nowplaying").setDescription("Zeigt den aktuellen Titel").toJSON(),
  new SlashCommandBuilder().setName("leave").setDescription("Trennt LunovaBot vom Sprachkanal").toJSON()
];
function embed(title, description) {
  return new EmbedBuilder().setColor(COLOR).setTitle(title).setDescription(description || " ").setFooter({ text: "LunovaBot Musik" }).setTimestamp();
}
function isReady() { return Boolean(manager && manager.useable); }
function getPlayer(guildId) { return manager ? manager.getPlayer(guildId) : null; }
function formatDuration(ms) {
  const total = Math.floor((Number(ms) || 0) / 1000);
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map((n, i) => i === 0 ? String(n) : String(n).padStart(2, "0")).join(":");
}
async function reply(interaction, title, description) {
  const payload = { embeds: [embed(title, description)], ephemeral: true };
  if (interaction.deferred || interaction.replied) return interaction.followUp(payload);
  return interaction.reply(payload);
}
function init(client) {
  const host = process.env.LAVALINK_HOST;
  const password = process.env.LAVALINK_PASSWORD;
  if (!host || !password) {
    console.warn("Music module: LAVALINK_HOST / LAVALINK_PASSWORD are not configured.");
    return;
  }
  manager = new LavalinkManager({
    nodes: [{ id: process.env.LAVALINK_NODE_ID || "lunova-main", host, port: Number(process.env.LAVALINK_PORT || 2333), authorization: password, secure: process.env.LAVALINK_SECURE === "true", retryAmount: 5, retryDelay: 10000 }],
    sendToShard: (guildId, payload) => client.guilds.cache.get(guildId)?.shard?.send(payload),
    autoSkip: true,
    client: { id: client.user.id, username: client.user.username },
    playerOptions: { defaultSearchPlatform: "ytsearch", onDisconnect: { autoReconnect: true, destroyPlayer: false }, onEmptyQueue: { destroyAfterMs: 30000 } },
    queueOptions: { maxPreviousTracks: 10 }
  });
  manager.on("trackStart", (player, track) => {
    const channel = client.channels.cache.get(player.textChannelId);
    if (!channel || !channel.isTextBased()) return;
    const info = track.info || {};
    const card = embed("🎶 Jetzt läuft", "**" + String(info.title || "Unbekannter Titel").slice(0, 180) + "**\n" + String(info.author || "Unbekannter Interpret").slice(0, 120))
      .addFields({ name: "Dauer", value: info.isStream ? "Live" : formatDuration(info.duration), inline: true });
    if (info.uri) card.setURL(info.uri);
    if (info.artworkUrl) card.setThumbnail(info.artworkUrl);
    channel.send({ embeds: [card] }).catch(() => {});
  });
  manager.on("queueEnd", player => {
    if (failedGuilds.has(player.guildId)) {
      failedGuilds.delete(player.guildId);
      return;
    }
    const channel = client.channels.cache.get(player.textChannelId);
    if (channel && channel.isTextBased()) channel.send({ embeds: [embed("Warteschlange beendet", "Alle Titel wurden abgespielt.")] }).catch(() => {});
  });
  manager.on("trackError", (player, track, payload) => {
    failedGuilds.add(player.guildId);
    const info = track?.info || {};
    console.error("LAVALINK_TRACK_ERROR", JSON.stringify({
      guildId: player?.guildId,
      title: info.title,
      identifier: info.identifier,
      sourceName: info.sourceName,
      uri: info.uri,
      payload
    }, null, 2));
  });
  manager.on("trackStuck", (player, track, payload) => {
    const info = track?.info || {};
    console.error("LAVALINK_TRACK_STUCK", JSON.stringify({
      guildId: player?.guildId, title: info.title, identifier: info.identifier,
      thresholdMs: payload?.thresholdMs, payload
    }, null, 2));
  });
  manager.on("nodeError", (node, error) => console.error("LAVALINK_NODE_ERROR", node?.id, error?.stack || error));
  manager.on("nodeDisconnect", (node, code, reason) => console.error("LAVALINK_NODE_DISCONNECT", node?.id, code, reason));
  manager.init({ id: client.user.id, username: client.user.username }).catch(error => console.error("Lavalink initialization failed:", error));
}
async function handleInteraction(interaction) {
  if (!interaction.isChatInputCommand() || !commands.some(command => command.name === interaction.commandName)) return;
  if (!interaction.guildId) return reply(interaction, "Nur auf einem Server verfügbar", "Musikbefehle funktionieren in einem Discord-Server.");
  const settings = getGuildSettings(interaction.guildId);
  if (!settings.music || !settings.music.enabled) return reply(interaction, "Musikmodul deaktiviert", "Aktiviere zuerst das Musikmodul im LunovaBot-Dashboard.");
  if (!isReady()) return reply(interaction, "Musikdienst nicht verbunden", "Der Musikserver ist noch nicht eingerichtet oder gerade nicht erreichbar. Die Lavalink-Verbindung muss in der Bot-Hosting-Umgebung konfiguriert sein.");
  const name = interaction.commandName;
  let player = getPlayer(interaction.guildId);
  if (name === "play") {
    const voice = interaction.member?.voice?.channel;
    if (!voice) return reply(interaction, "Sprachkanal fehlt", "Betrete zuerst einen Sprachkanal.");
    if (player && player.voiceChannelId && player.voiceChannelId !== voice.id) return reply(interaction, "Bereits in einem Sprachkanal", "LunovaBot spielt bereits in einem anderen Sprachkanal.");
    await interaction.deferReply();
    try {
      if (!player) player = manager.createPlayer({ guildId: interaction.guildId, voiceChannelId: voice.id, textChannelId: interaction.channelId, selfDeaf: true, volume: settings.music.defaultVolume || 70 });
      await player.connect();
      const query = interaction.options.getString("suche", true).trim();
      const isUrl = /^https?:\/\//i.test(query);
      let result;
      if (isUrl) {
        result = await player.search({ query }, interaction.user);
      } else {
        // Alle Quellen nacheinander testen. Spotify benötigt eigene API-Zugangsdaten;
        // YouTube läuft über das aktuelle Lavalink-Plugin, SoundCloud bleibt letzter Fallback.
        const providers = [];
        if (process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET) providers.push(["Spotify", `spsearch:${query}`]);
        providers.push(["YouTube", `ytsearch:${query}`], ["SoundCloud", `scsearch:${query}`]);
        for (const [provider, providerQuery] of providers) {
          try {
            const found = await player.search({ query: providerQuery }, interaction.user);
            if (found?.tracks?.length) {
              result = found;
              console.log(`Musiksuche erfolgreich: ${provider} (${found.tracks.length} Treffer)`);
              break;
            }
            console.warn(`Musiksuche: Keine Treffer bei ${provider}.`);
          } catch (searchError) {
            console.warn(`Musiksuche ${provider} fehlgeschlagen:`, searchError?.message || searchError);
          }
        }
      }
      if (!result || !result.tracks || !result.tracks.length) return interaction.editReply({ embeds: [embed("Nichts gefunden", "Keine Musikquelle hat einen Titel geliefert. Prüfe in der Bot-Hosting-Konsole, ob die YouTube- und LavaSrc-Plugins geladen wurden. Spotify-Suche benötigt zusätzlich SPOTIFY_CLIENT_ID und SPOTIFY_CLIENT_SECRET.")] });
      const tracks = result.loadType === "playlist" ? result.tracks.slice(0, 50) : [result.tracks[0]];
      const max = settings.music.maxQueueSize || 100;
      if (player.queue.tracks.length + tracks.length > max) return interaction.editReply({ embeds: [embed("Warteschlange voll", "Die maximale Warteschlangenlänge wurde erreicht.")] });
      await player.queue.add(tracks);
      if (!player.playing && !player.paused) await player.play();
      const first = tracks[0].info || {};
      const desc = tracks.length > 1 ? "**" + tracks.length + " Titel** wurden hinzugefügt." : "**" + (first.title || "Titel") + "** wurde hinzugefügt.";
      return interaction.editReply({ embeds: [embed("Zur Warteschlange hinzugefügt", desc).addFields({ name: "Hinzugefügt von", value: interaction.user.username, inline: true })] });
    } catch (error) {
      console.error("Music play failed:", error);
      return interaction.editReply({ embeds: [embed("Wiedergabe fehlgeschlagen", "Der Titel konnte nicht geladen werden. Prüfe, ob deine Lavalink-Quelle den Link unterstützt.")] });
    }
  }
  if (!player || !player.voiceChannelId) return reply(interaction, "Keine Wiedergabe aktiv", "Starte zuerst mit /play eine Wiedergabe.");
  const voiceId = interaction.member?.voice?.channelId;
  if (!voiceId || player.voiceChannelId !== voiceId) return reply(interaction, "Falscher Sprachkanal", "Du musst im selben Sprachkanal wie LunovaBot sein.");
  const djRole = settings.music.djRoleId;
  const canControl = !djRole || interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) || interaction.member?.roles?.cache?.has(djRole);
  if (!canControl && ["pause","resume","skip","stop","volume","loop","shuffle","leave"].includes(name)) return reply(interaction, "Keine Berechtigung", "Diese Steuerung ist auf die DJ-Rolle beschränkt.");
  try {
    if (name === "pause") { await player.pause(); return reply(interaction, "Pausiert", "Die Musik wurde pausiert."); }
    if (name === "resume") { await player.resume(); return reply(interaction, "Weiter geht's", "Die Wiedergabe wurde fortgesetzt."); }
    if (name === "skip") { await player.skip(); return reply(interaction, "Übersprungen", "Der nächste Titel wird abgespielt."); }
    if (name === "stop") { await player.stopPlaying(true); return reply(interaction, "Gestoppt", "Die Wiedergabe wurde gestoppt und die Warteschlange geleert."); }
    if (name === "volume") {
      const value = interaction.options.getInteger("wert", true);
      await player.setVolume(value);
      return reply(interaction, "Lautstärke geändert", "Die Lautstärke beträgt jetzt **" + value + "%**.");
    }
    if (name === "loop") {
      const mode = interaction.options.getString("modus", true);
      await player.setRepeatMode(mode);
      return reply(interaction, "Wiederholung geändert", "Modus: **" + (mode === "off" ? "Aus" : mode === "track" ? "Titel" : "Warteschlange") + "**.");
    }
    if (name === "shuffle") {
      if (!player.queue.tracks.length) return reply(interaction, "Warteschlange leer", "Es gibt keine Titel zum Mischen.");
      await player.queue.shuffle();
      return reply(interaction, "Gemischt", "Die Warteschlange wurde gemischt.");
    }
    if (name === "queue") {
      const tracks = player.queue.getTracks(0, 10);
      const current = player.queue.current && player.queue.current.info;
      const lines = [];
      if (current) lines.push("**Jetzt:** " + current.title);
      tracks.forEach((track, index) => lines.push((index + 1) + ". " + String(track.info?.title || "Unbekannter Titel").slice(0, 90)));
      if (!lines.length) lines.push("Die Warteschlange ist leer.");
      return reply(interaction, "🎵 Musik-Warteschlange", lines.join("\n").slice(0, 3800));
    }
    if (name === "nowplaying") {
      const current = player.queue.current && player.queue.current.info;
      if (!current) return reply(interaction, "Nichts wird abgespielt", "Aktuell läuft kein Titel.");
      const card = embed("🎶 Jetzt läuft", "**" + (current.title || "Unbekannter Titel") + "**\n" + (current.author || "Unbekannter Interpret"))
        .addFields({ name: "Dauer", value: current.isStream ? "Live" : formatDuration(current.duration), inline: true }, { name: "Lautstärke", value: String(player.volume) + "%", inline: true });
      if (current.uri) card.setURL(current.uri);
      if (current.artworkUrl) card.setThumbnail(current.artworkUrl);
      return interaction.reply({ embeds: [card] });
    }
    if (name === "leave") {
      await player.destroy("Musikbefehl /leave", true);
      return reply(interaction, "Sprachkanal verlassen", "LunovaBot hat die Wiedergabe beendet und den Sprachkanal verlassen.");
    }
  } catch (error) {
    console.error("Music command failed:", error);
    return reply(interaction, "Aktion fehlgeschlagen", "Die Musikaktion konnte gerade nicht ausgeführt werden.");
  }
}
function sendRawData(data) { if (manager) manager.sendRawData(data); }
module.exports = { commands, init, handleInteraction, sendRawData };
