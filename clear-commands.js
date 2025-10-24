const { REST } = require("@discordjs/rest");
const { Routes } = require("discord.js");
require("dotenv").config();

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log("🔄 مسح كل أوامر السيرفر...");
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: [] }
    );
    console.log("✅ تم مسح كل الأوامر القديمة");
  } catch (error) {
    console.error(error);
  }
})();
