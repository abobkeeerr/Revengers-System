const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('acc')
        .setDescription('أوامر accept و verify')
        .addSubcommand(subcommand =>
            subcommand
                .setName('accept')
                .setDescription('إعطاء رتبة accept')
                .addUserOption(option =>
                    option.setName('member')
                        .setDescription('الشخص المطلوب')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('newname')
                        .setDescription('الاسم الجديد (اختياري)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('verify')
                .setDescription('إعطاء رتب verify')
                .addUserOption(option =>
                    option.setName('member')
                        .setDescription('الشخص المطلوب')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('newname')
                        .setDescription('الاسم الجديد (اختياري)')
                        .setRequired(false))),
    async execute(interaction) {
        const member = interaction.options.getUser('member');
        const guildMember = interaction.guild.members.cache.get(member.id);
        const newName = interaction.options.getString('newname');

        const acceptRole = '1429212430222884935';
        const verifyRoles = ['1424033670116671548', '1424033662130982952'];

        if (!guildMember) {
            return interaction.reply({ content: '❌ لم أستطع العثور على هذا العضو.', ephemeral: true });
        }

        if (interaction.options.getSubcommand() === 'accept') {
            await guildMember.roles.add(acceptRole);
            if (newName) await guildMember.setNickname(newName).catch(() => {});
            return interaction.reply({ content: `✅ تم إعطاء رتبة Accept للمستخدم <@${member.id}>${newName ? ` وتغيير اسمه إلى ${newName}` : ''}.`, ephemeral: true });
        }

        if (interaction.options.getSubcommand() === 'verify') {
            for (const role of verifyRoles) {
                await guildMember.roles.add(role);
            }
            if (newName) await guildMember.setNickname(newName).catch(() => {});
            return interaction.reply({ content: `✅ تم إعطاء رتب Verify للمستخدم <@${member.id}>${newName ? ` وتغيير اسمه إلى ${newName}` : ''}.`, ephemeral: true });
        }
    },
};
