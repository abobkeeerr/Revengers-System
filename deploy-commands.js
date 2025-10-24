require("dotenv").config();
const { REST, Routes, SlashCommandBuilder } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("accept")
    .setDescription("قبول العضوOutFaction")
    .addUserOption(option => option.setName("user").setDescription("العضو").setRequired(true))
    .addStringOption(option => option.setName("name").setDescription("الاسم الجديد").setRequired(false)),

  new SlashCommandBuilder()
    .setName("verify")
    .setDescription("تفعيل عضو InFaction")
    .addUserOption(option => option.setName("user").setDescription("العضو").setRequired(true))
    .addStringOption(option => option.setName("name").setDescription("الاسم الجديد").setRequired(false)),

  new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("لوحة التحكم للترحيب"),
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log('⏳ تسجيل الأوامر...');
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), // مؤقت لتجربة السيرفر فقط
      { body: commands },
    );
    console.log('✅ تم تسجيل الأوامر بنجاح!');
  } catch (error) {
    console.error(error);
  }
})();
