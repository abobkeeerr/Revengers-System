require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  PermissionFlagsBits,
  Collection,
} = require("discord.js");
const { readFileSync, writeFileSync, existsSync, mkdirSync } = require("fs");
const path = require("path");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

// --- قاعدة البيانات ---
const dbDir = path.join(__dirname, "database");
if (!existsSync(dbDir)) mkdirSync(dbDir);
const dbPath = path.join(dbDir, "welcome.json");

function readData() {
  try {
    if (!existsSync(dbPath)) {
      const initialData = {
        title: "مرحباً بك في {server.name}!",
        message: "أهلاً {user.mention} في {server.name}! نحن الآن {member.count} أعضاء.",
        banner: "",
        thumbnail: "",
        channel: "",
        role: "",
        enabled: false,
        dm: false,
        logs: [],
        color: "#0099FF",
      };
      writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    const data = readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(data || "{}");
    if (!Array.isArray(parsed.logs)) parsed.logs = [];
    return parsed;
  } catch {
    const initialData = {
      title: "مرحباً بك في {server.name}!",
      message: "أهلاً {user.mention} في {server.name}! نحن الآن {member.count} أعضاء.",
      banner: "",
      thumbnail: "",
      channel: "",
      role: "",
      enabled: false,
      dm: false,
      logs: [],
      color: "#0099FF",
    };
    writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
    return initialData;
  }
}

function writeData(data) {
  writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// --- لوق الأوامر ---
async function sendCommandLog(executor, target, command, guild) {
  try {
    const logChannelId = "1430367524922593474"; // ID channel
    const logChannel = guild.channels.cache.get(logChannelId);
    if (!logChannel) return;

    // أولاً منشن العضو
    await logChannel.send(`<@690687490805465119>`);

    // بعدين الـ Embed
    const embed = new EmbedBuilder()
      .setTitle("Moderation Commands Logs")
      .setColor("#bc1215")
      .addFields(
        { name: "Responsible Moderator", value: `<@${executor.id}>`, inline: true },
        { name: "Member", value: `<@${target.id}>`, inline: true },
        { name: "Command", value: `/${command}`, inline: true },
        { name: "Time", value: new Date().toLocaleString("en-US") }
      );

    await logChannel.send({ embeds: [embed] });
  } catch (err) {
    console.error("Error sending command log:", err);
  }
}


// --- لوحة التحكم ---
function hexToInt(hexColor) {
  try {
    return parseInt(hexColor.replace("#", ""), 16);
  } catch {
    return 0x0099ff;
  }
}

function createControlPanel() {
  const data = readData();
  const embed = new EmbedBuilder()
    .setTitle("Control Panel: Welcome Settings")
    .setDescription("Use the buttons below to customize the welcome message.")
    .setColor(hexToInt(data.color));

  return { embeds: [embed], components: [] }; // أزرار يمكن إضافتها لاحقاً
}

// --- التعامل مع التفاعلات ---
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const { commandName } = interaction;
    const ALLOWED_ROLE = ["1431275342374637721", "1424082528251281458", "1424033562742493254"];

    if (commandName === "welcome") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        if (!interaction.replied && !interaction.deferred) {
          return await interaction.reply({ content: "❌ You do not have permission", ephemeral: true });
        }
        return;
      }

      if (!interaction.replied && !interaction.deferred) {
        return await interaction.reply(createControlPanel());
      }
    }

    if (["verify", "accept"].includes(commandName)) {
      const member = interaction.options.getUser("user");
      if (!member) {
        if (!interaction.replied && !interaction.deferred) {
          return await interaction.reply({ content: "❌ No member specified!", ephemeral: true });
        }
        return;
      }

      if (!interaction.member.roles.cache.some(r => ALLOWED_ROLE.includes(r.id))) {
        if (!interaction.replied && !interaction.deferred) {
          return await interaction.reply({ content: "❌ You do not have permission", ephemeral: true });
        }
        return;
      }

      // تأجيل الرد لتجنب مشكلة تكرار التفاعل
      if (!interaction.replied && !interaction.deferred) {
        await interaction.deferReply({ ephemeral: true });
      }

      const memberObj = await interaction.guild.members.fetch(member.id);

      if (commandName === "verify") {
        const VERIFY_ROLE_IDS = ["1424033670116671548", "1424033662130982952"];
        for (const roleId of VERIFY_ROLE_IDS) {
          const role = interaction.guild.roles.cache.get(roleId);
          if (role) await memberObj.roles.add(role);
        }
      } else if (commandName === "accept") {
        const ACCEPT_ROLE_ID = "1429212430222884935";
        await memberObj.roles.add(ACCEPT_ROLE_ID);
      }

      await sendCommandLog(interaction.user, member, commandName, interaction.guild);

      if (interaction.deferred) {
        await interaction.editReply(`✅ ${commandName === "verify" ? "Verified" : "Accepted"} ${member.tag}`);
      } else if (!interaction.replied) {
        await interaction.reply({ content: `✅ ${commandName === "verify" ? "Verified" : "Accepted"} ${member.tag}`, ephemeral: true });
      }
    }
  } catch (err) {
    console.error("Error handling interaction:", err);
    try {
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: "❌ An error occurred", ephemeral: true });
      } else if (interaction.deferred) {
        await interaction.editReply("❌ An error occurred");
      }
    } catch {}
  }
});

// --- جاهزية البوت ---
client.once("ready", () => {
  console.log(`✅ Bot is Ready! ${client.user.tag}`);
  client.user.setPresence({ status: "dnd", activities: [{ name: "revengers", type: 3 }] });
});

// --- تسجيل الدخول ---
client.login(process.env.TOKEN);
