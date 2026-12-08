const { DisTube } = require("distube");
const { YouTubePlugin } = require("@distube/youtube");
const { SoundCloudPlugin } = require("@distube/soundcloud");
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const { getGuildSettings } = require("./config-store");

const COLOR = 0x8b5cf6;
let distube = null;

const commands = [
  new SlashCommandBuilder().setName("play").setDescription("Spielt einen Titel oder fügt ihn zur Warteschlange hinzu")
    .addStringOption(o => o.setName("suche").setDescription("Titel oder Musik-Link").setRequired(true).setMaxLength(500)).toJSON(),
  new SlashCommandBuilder().setName("pause").setDescription("Pausiert die aktuelle Wiedergabe").toJSON(),
  new SlashCommandBuilder().setName("resume").setDescription("Setzt die Wiedergabe fort").toJSON(),
  new SlashCommandBuilder().setName("skip").setDescription("Überspringt den aktuellen Titel").toJSON(),
  new SlashCommandBuilder().setName("stop").setDescription("Stoppt die Wiedergabe und leert die Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("queue").setDescription("Zeigt die Musik-Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("volume").setDescription("Stellt die Lautstärke ein")
    .addIntegerOption(o => o.setName("wert").setDescription("Lautstärke in Prozent (1–100)").setRequired(true).setMinValue(1).setMaxValue(100)).toJSON(),
  new SlashCommandBuilder().setName("loop").setDescription("Stellt die Wiederholung ein")
    .addStringOption(o => o.setName("modus").setDescription("Wiederholungsmodus").setRequired(true)
      .addChoices({ name: "Aus", value: "off" }, { name: "Titel", value: "track" }, { name: "Warteschlange", value: "queue" })).toJSON(),
  new SlashCommandBuilder().setName("shuffle").setDescription("Mischt die Warteschlange").toJSON(),
  new SlashCommandBuilder().setName("nowplaying").setDescription("Zeigt den aktuellen Titel").toJSON(),
  new SlashCommandBuilder().setName("leave").setDescription("Trennt LunovaBot vom Sprachkanal").toJSON()
];

function embed(title, description) {
  return new EmbedBuilder().setColor(COLOR).setTitle(title).setDescription(description || " ")
    .setFooter({ text: "LunovaBot Musik" }).setTimestamp();
}
function getQueue(guildId) {
  return distube ? distube.getQueue(guildId) : null;
}
function serializeSong(song) {
 const member=song?.member, user=member?.user||song?.user; let avatar=null;
 try { avatar=user?.displayAvatarURL?.({extension:"png",size:96})||null; } catch {}
 return song?{title:String(song.name||"Unbekannter Titel").slice(0,180),artist:String(song.uploader?.name||"Unbekannter Interpret").slice(0,120),url:typeof song.url==="string"?song.url:null,thumbnail:typeof song.thumbnail==="string"?song.thumbnail:null,source:String(song.source||"unknown"),duration:String(song.formattedDuration||"Unbekannt"),requester:user?{id:user.id,name:String(member?.displayName||user.globalName||user.username||"Unbekannt"),avatar}:null}:null;
}
function getMusicState(guildId) {
 const queue=getQueue(guildId); if(!queue)return{active:false,paused:false,volume:0,voiceChannel:null,current:null,upcoming:[]};
 const songs=Array.isArray(queue.songs)?queue.songs:[];
 return{active:songs.length>0&&!queue.stopped,paused:Boolean(queue.paused),volume:Number(queue.volume||0),voiceChannel:queue.voiceChannel?.name||null,current:serializeSong(songs[0]),upcoming:songs.slice(1,26).map(serializeSong)};
}

async function reply(interaction, title, description) {
  const payload = { embeds: [embed(title, description)], ephemeral: true };
  if (interaction.deferred || interaction.replied) return interaction.followUp(payload);
  return interaction.reply(payload);
}
function init(client) {
  if (distube) return distube;
  try {
    distube = new DisTube(client, {
      emitNewSongOnly: true,
      emitAddSongWhenCreatingQueue: false,
      plugins: [new SoundCloudPlugin(), new YouTubePlugin()]
    });

    distube.on("playSong", (queue, song) => {
      const card = embed("🎶 Jetzt läuft", "**" + String(song.name || "Unbekannter Titel").slice(0, 180) +
        "**\n" + String(song.uploader?.name || "Unbekannter Interpret").slice(0, 120))
        .addFields({ name: "Dauer", value: song.formattedDuration || "Unbekannt", inline: true },
          { name: "Quelle", value: String(song.source || "Unbekannt"), inline: true });
      if (song.url) card.setURL(song.url);
      if (song.thumbnail) card.setThumbnail(song.thumbnail);
      queue.textChannel?.send({ embeds: [card] }).catch(() => {});
    });

    distube.on("addSong", (queue, song) => {
      queue.textChannel?.send({ embeds: [embed("Zur Warteschlange hinzugefügt",
        "**" + String(song.name || "Unbekannter Titel").slice(0, 180) + "** · " + (song.formattedDuration || "Unbekannt"))] }).catch(() => {});
    });

    distube.on("finish", queue => {
      queue.textChannel?.send({ embeds: [embed("Warteschlange beendet", "Alle Titel wurden abgespielt.")] }).catch(() => {});
    });

    distube.on("empty", queue => {
      queue.textChannel?.send({ embeds: [embed("Sprachkanal leer", "Die Wiedergabe wurde beendet, weil niemand mehr im Sprachkanal ist.")] }).catch(() => {});
    });

    distube.on("error", (error, queue, song) => {
      console.error("DISTUBE_PLAYBACK_ERROR", error?.stack || error);
      const title = song?.name ? String(song.name).slice(0, 160) : "Der Titel";
      queue?.textChannel?.send({ embeds: [embed("Wiedergabe fehlgeschlagen",
        "**" + title + "** konnte von der Quelle gerade nicht abgespielt werden. Versuche bitte einen anderen Titel oder eine andere Quelle.")] }).catch(() => {});
    });

    console.log("DisTube Musikdienst initialisiert (YouTube + SoundCloud).");
    return distube;
  } catch (error) {
    distube = null;
    console.error("DisTube initialization failed:", error);
    return null;
  }
}

async function handleInteraction(interaction) {
  if (!interaction.isChatInputCommand() || !commands.some(command => command.name === interaction.commandName)) return;
  if (!interaction.guildId) return reply(interaction, "Nur auf einem Server verfügbar", "Musikbefehle funktionieren in einem Discord-Server.");
  const settings = getGuildSettings(interaction.guildId);
  if (!settings.music || !settings.music.enabled) return reply(interaction, "Musikmodul deaktiviert", "Aktiviere zuerst das Musikmodul im LunovaBot-Dashboard.");
  if (!distube) return reply(interaction, "Musikdienst nicht bereit", "Der Musikdienst konnte nicht gestartet werden. Bitte prüfe die Bot-Konsole.");

  const name = interaction.commandName;
  let queue = getQueue(interaction.guildId);

  if (name === "play") {
    const voice = interaction.member?.voice?.channel;
    if (!voice) return reply(interaction, "Sprachkanal fehlt", "Betrete zuerst einen Sprachkanal.");
    if (queue?.voiceChannel && queue.voiceChannel.id !== voice.id) {
      return reply(interaction, "Bereits in einem Sprachkanal", "LunovaBot spielt bereits in einem anderen Sprachkanal.");
    }
    await interaction.deferReply({ ephemeral: true });
    const query = interaction.options.getString("suche", true).trim();
    try {
      // Set the voice channel to the highest bitrate Discord allows for this server.
      // This changes only the channel the user is currently playing music in.
      const me = interaction.guild.members.me;
      const canManageChannel = voice.permissionsFor(me)?.has(PermissionFlagsBits.ManageChannels);
      if (canManageChannel && voice.type === ChannelType.GuildVoice) {
        const tier = Number(interaction.guild.premiumTier || 0);
        const maxBitrate = interaction.guild.features?.includes("VIP_REGIONS")
          ? 384000
          : ({ 0: 96000, 1: 128000, 2: 256000, 3: 384000 }[tier] || 96000);
        if (voice.bitrate < maxBitrate) {
          await voice.setBitrate(maxBitrate, "LunovaBot: automatisch höchste erlaubte Musik-Bitrate");
          console.log(`MUSIC_CHANNEL_BITRATE_SET ${voice.id} ${maxBitrate}`);
        }
      } else if (!canManageChannel) {
        console.warn(`MUSIC_CHANNEL_BITRATE_SKIPPED ${voice.id}: missing ManageChannels permission`);
      }
      await distube.play(voice, query, { member: interaction.member, textChannel: interaction.channel });
      return interaction.editReply({ embeds: [embed("Musik wird geladen", "Deine Anfrage wurde an DisTube übergeben. Sobald der Titel startet, erscheint eine Now-Playing-Einblendung.")] });
    } catch (error) {
      console.error("DisTube play failed:", error?.stack || error);
      const reason = /No result|not found|cannot find/i.test(error?.message || "")
        ? "Es wurde kein passender Titel gefunden."
        : "Die Quelle konnte den Titel gerade nicht laden. Versuche bitte einen anderen Titel oder Link.";
      return interaction.editReply({ embeds: [embed("Wiedergabe fehlgeschlagen", reason)] });
    }
  }

  if (!queue || !queue.voiceChannel) return reply(interaction, "Keine Wiedergabe aktiv", "Starte zuerst mit /play eine Wiedergabe.");
  const voiceId = interaction.member?.voice?.channelId;
  if (!voiceId || queue.voiceChannel.id !== voiceId) return reply(interaction, "Falscher Sprachkanal", "Du musst im selben Sprachkanal wie LunovaBot sein.");

  const djRole = settings.music.djRoleId;
  const canControl = !djRole || interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) || interaction.member?.roles?.cache?.has(djRole);
  if (!canControl && ["pause", "resume", "skip", "stop", "volume", "loop", "shuffle", "leave"].includes(name)) {
    return reply(interaction, "Keine Berechtigung", "Diese Steuerung ist auf die DJ-Rolle beschränkt.");
  }

  try {
    if (name === "pause") {
      await queue.pause();
      return reply(interaction, "Pausiert", "Die Musik wurde pausiert.");
    }
    if (name === "resume") {
      await queue.resume();
      return reply(interaction, "Weiter geht's", "Die Wiedergabe wurde fortgesetzt.");
    }
    if (name === "skip") {
      await queue.skip();
      return reply(interaction, "Übersprungen", "Der nächste Titel wird abgespielt.");
    }
    if (name === "stop" || name === "leave") {
      await queue.stop();
      return reply(interaction, name === "leave" ? "Sprachkanal verlassen" : "Gestoppt",
        name === "leave" ? "LunovaBot hat die Wiedergabe beendet." : "Die Wiedergabe wurde gestoppt und die Warteschlange geleert.");
    }
    if (name === "volume") {
      const value = interaction.options.getInteger("wert", true);
      queue.setVolume(value);
      return reply(interaction, "Lautstärke geändert", "Die Lautstärke beträgt jetzt **" + value + "%**.");
    }
    if (name === "loop") {
      const mode = interaction.options.getString("modus", true);
      const repeatMode = mode === "track" ? 1 : mode === "queue" ? 2 : 0;
      queue.setRepeatMode(repeatMode);
      return reply(interaction, "Wiederholung geändert", "Modus: **" + (mode === "off" ? "Aus" : mode === "track" ? "Titel" : "Warteschlange") + "**.");
    }
    if (name === "shuffle") {
      if (queue.songs.length < 2) return reply(interaction, "Zu wenig Titel", "Füge zuerst weitere Titel zur Warteschlange hinzu.");
      await queue.shuffle();
      return reply(interaction, "Gemischt", "Die Warteschlange wurde gemischt.");
    }
    if (name === "queue") {
      const songs = queue.songs.slice(0, 11);
      const current = songs[0];
      const lines = [];
      if (current) lines.push("**Jetzt:** " + String(current.name || "Unbekannter Titel").slice(0, 100));
      songs.slice(1).forEach((song, index) => lines.push((index + 1) + ". " + String(song.name || "Unbekannter Titel").slice(0, 100)));
      if (!lines.length) lines.push("Die Warteschlange ist leer.");
      return reply(interaction, "🎵 Musik-Warteschlange", lines.join("\n").slice(0, 3800));
    }
    if (name === "nowplaying") {
      const current = queue.songs[0];
      if (!current) return reply(interaction, "Nichts wird abgespielt", "Aktuell läuft kein Titel.");
      const card = embed("🎶 Jetzt läuft", "**" + String(current.name || "Unbekannter Titel").slice(0, 180) +
        "**\n" + String(current.uploader?.name || "Unbekannter Interpret").slice(0, 120))
        .addFields({ name: "Dauer", value: current.formattedDuration || "Unbekannt", inline: true },
          { name: "Lautstärke", value: String(queue.volume) + "%", inline: true });
      if (current.url) card.setURL(current.url);
      if (current.thumbnail) card.setThumbnail(current.thumbnail);
      return interaction.reply({ embeds: [card], ephemeral: true });
    }
  } catch (error) {
    console.error("DisTube command failed:", error?.stack || error);
    return reply(interaction, "Aktion fehlgeschlagen", "Die Musikaktion konnte gerade nicht ausgeführt werden.");
  }
}

async function controlMusic(guildId, userId, action, client) {
  const allowed = new Set(["pause", "resume", "skip"]);
  if (!allowed.has(action)) throw new Error("Diese Aktion ist nicht erlaubt.");
  const queue = getQueue(guildId);
  if (!queue?.voiceChannel) throw new Error("Aktuell läuft keine Musik.");
  const guild = await client.guilds.fetch(guildId);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) throw new Error("Discord-Mitglied konnte nicht gefunden werden.");
  if (member.voice?.channelId !== queue.voiceChannel.id) throw new Error("Du musst im selben Sprachkanal wie LunovaBot sein.");
  const settings = getGuildSettings(guildId);
  const djRole = settings.music?.djRoleId;
  const isAdmin = member.permissions?.has(PermissionFlagsBits.ManageGuild);
  if (djRole && !isAdmin && !member.roles.cache.has(djRole)) throw new Error("Für die Musiksteuerung benötigst du die DJ-Rolle.");
  if (action === "pause") await queue.pause();
  if (action === "resume") await queue.resume();
  if (action === "skip") await queue.skip();
  return getMusicState(guildId);
}
module.exports = { commands, init, handleInteraction, getMusicState, controlMusic };
