require("dotenv").config();
const { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  PermissionFlagsBits, 
  Collection 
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
const dbPath = path.join(__dirname, "database", "welcome.json");
if (!existsSync(path.join(__dirname, "database"))) mkdirSync(path.join(__dirname, "database"));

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

function addLog(action, userId) {
  const data = readData();
  data.logs.push({ action, userId, timestamp: new Date().toISOString() });
  if (data.logs.length > 50) data.logs = data.logs.slice(-50);
  writeData(data);
}

function isValidUrl(string) {
  try { new URL(string); return true; } catch { return false; }
}

function processText(text, user, guild) {
  return text
    .replace(/{user.mention}/g, `<@${user.id}>`)
    .replace(/{user.name}/g, user.username)
    .replace(/{user.tag}/g, user.tag)
    .replace(/{server.name}/g, guild.name)
    .replace(/{member.count}/g, guild.memberCount.toString());
}

function hexToInt(hexColor) {
  try { return parseInt(hexColor.replace("#", ""), 16); } catch { return 0x0099ff; }
}

// --- لوحة التحكم ---
function createControlPanel(page = "main") {
  const data = readData();
  const color = hexToInt(data.color);

  if (page === "logs") {
    const logsEmbed = new EmbedBuilder()
      .setTitle("📜 سجل التعديلات - الصفحة 1")
      .setColor(color);

    const recentLogs = data.logs.slice(-10).reverse();
    logsEmbed.setDescription(
      recentLogs.length
        ? recentLogs.map((log, i) => `**${i + 1}.** ${new Date(log.timestamp).toLocaleString("ar-SA")} - ${log.action}`).join("\n")
        : "لا يوجد سجلات حتى الآن"
    );

    return {
      embeds: [logsEmbed],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("logs_prev").setLabel("السابق").setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId("logs_next").setLabel("التالي").setStyle(ButtonStyle.Secondary).setDisabled(data.logs.length <= 10),
          new ButtonBuilder().setCustomId("back_main").setLabel("العودة للرئيسية").setStyle(ButtonStyle.Primary)
        ),
      ],
    };
  }

  const embed = new EmbedBuilder()
    .setTitle("لوحة التحكم: إعدادات الترحيب")
    .setDescription("استخدم الأزرار أدناه لتخصيص رسالة الترحيب.")
    .setColor(color);

  if (data.thumbnail && isValidUrl(data.thumbnail)) embed.setThumbnail(data.thumbnail);
  if (data.banner && isValidUrl(data.banner)) embed.setImage(data.banner);

  embed.addFields(
    { name: "الحالة", value: data.enabled ? "✅ مفعل" : "❌ معطل", inline: true },
    { name: "القناة", value: data.channel ? `<#${data.channel}>` : "❌ غير محددة", inline: true },
    { name: "الرتبة التلقائية", value: data.role ? `<@&${data.role}>` : "❌ غير محددة", inline: true },
    { name: "الرسالة الخاصة", value: data.dm ? "✅ مفعلة" : "❌ معطلة", inline: true },
    { name: "لون الرسالة", value: data.color || "#0099FF", inline: true }
  );

  return { embeds: [embed], components: createControlButtons() };
}

function createControlButtons() {
  const data = readData();
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("set_welcome").setLabel("📝 ضبط الترحيب").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("set_channel").setLabel("📍 تحديد القناة").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("show_variables").setLabel("💡 شرح المتغيرات").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("set_color").setLabel("🎨 تغيير اللون").setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("set_role").setLabel("🎭 منح رتبة تلقائية").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("preview").setLabel("👀 معاينة الرسالة").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("toggle_dm").setLabel(data.dm ? "📩 إيقاف الرسائل الخاصة" : "📩 تفعيل الرسائل الخاصة").setStyle(data.dm ? ButtonStyle.Danger : ButtonStyle.Success),
      new ButtonBuilder().setCustomId("show_logs").setLabel("📜 سجل الإعدادات").setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("enable").setLabel("✅ تفعيل النظام").setStyle(ButtonStyle.Success).setDisabled(data.enabled),
      new ButtonBuilder().setCustomId("disable").setLabel("❌ تعطيل النظام").setStyle(ButtonStyle.Danger).setDisabled(!data.enabled),
      new ButtonBuilder().setCustomId("quick_setup").setLabel("⚡ الإعداد السريع").setStyle(ButtonStyle.Primary)
    ),
  ];
}

async function updateControlPanel(interaction, page = "main") {
  const panel = createControlPanel(page);
  await interaction.editReply(panel);
}

// --- interactionCreate ---
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const member = interaction.options.getUser("user");
  const newName = interaction.options.getString("name");
  if (!member) return interaction.reply({ content: "❌ لم يتم تحديد العضو!", ephemeral: true });

  // --- الرتبة المسموح لها ---
  const ALLOWED_ROLE = ["1431275342374637721", "1424082528251281458", "1424033562742493254"];
 // أي رتبة موجودة هنا يقدر يستخدم /accept و /verify
  function hasRolePermission(member) {
    return member.roles.cache.some(role => ALLOWED_ROLE.includes(role.id));
  }

  if (interaction.commandName === "verify") {
    const memberObj = await interaction.guild.members.fetch(member.id);

    if (!hasRolePermission(interaction.member)) {
      return interaction.reply({ content: "❌ ليس لديك صلاحية لاستخدام هذا الأمر", ephemeral: true });
    }

    const VERIFY_ROLE_IDS = ["1424033670116671548", "1424033662130982952"];
    for (const roleId of VERIFY_ROLE_IDS) {
      const role = interaction.guild.roles.cache.get(roleId);
      if (role) await memberObj.roles.add(role);
    }

    if (newName) await memberObj.setNickname(newName);
    await interaction.reply({ content: `✅ تم تفعيل بنجاح ${member.tag}`, ephemeral: true });
  }

  if (interaction.commandName === "accept") {
    const memberObj = await interaction.guild.members.fetch(member.id);

    if (!hasRolePermission(interaction.member)) {
      return interaction.reply({ content: "❌ ليس لديك صلاحية لاستخدام هذا الأمر", ephemeral: true });
    }

    const ACCEPT_ROLE_ID = "1429212430222884935";
    await memberObj.roles.add(ACCEPT_ROLE_ID);
    if (newName) await memberObj.setNickname(newName);
    await interaction.reply({ content: `✅ تم قبول بنجاح  ${member.tag}`, ephemeral: true });
  }

  if (interaction.commandName === "welcome") {
    if (!(interaction.member.permissions.has(PermissionFlagsBits.Administrator)))
      return interaction.reply({ content: "❌ ليس لديك صلاحية", ephemeral: true });
    await interaction.reply(createControlPanel());
  }
});

// --- messageCreate للأوامر النصية القديمة ---
client.on("messageCreate", async message => {
  if (message.author.bot) return;
  const PREFIX = "!";
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();
  const member = message.mentions.members.first();
  if (!member) return;
  const newName = args.slice(1).join(" ");

  if (command === "accept") {
    const ACCEPT_ROLE_ID = "1429212430222884935";
    await member.roles.add(ACCEPT_ROLE_ID);
    if (newName) await member.setNickname(newName);
  }

  if (command === "verify") {
    const VERIFY_ROLE_IDS = ["1424033670116671548", "1424033662130982952"];
    for (const roleId of VERIFY_ROLE_IDS) {
      const role = message.guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role);
    }
    if (newName) await member.setNickname(newName);
  }
});

// --- جاهزية البوت وحالته ---
client.once("ready", () => {
  console.log(`✅ Bot is Ready! ${client.user.tag}`);

  client.user.setPresence({
    status: "dnd",
    activities: [{ name: "revengers", type: 3 }]
  });
});

client.login(process.env.TOKEN);
