const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const settings = require('../utils/guildSettings');

const DEFAULT_HOURS = 24;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('accountage')
        .setDescription('View or set the minimum account age (in hours) required to join.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .setDMPermission(false)
        .addIntegerOption(option =>
            option
                .setName('hours')
                .setDescription('Minimum account age in hours (0 disables the check).')
                .setMinValue(0)
                .setMaxValue(8760)
                .setRequired(false)
        ),
    async execute(interaction) {
        const hours = interaction.options.getInteger('hours');

        if (hours === null) {
            const current = settings.get(interaction.guildId).minAccountAgeHours ?? DEFAULT_HOURS;
            console.log(`[AccountAge] ${interaction.user.tag} checked the limit in ${interaction.guild.name}: ${current}h`);
            return interaction.reply({
                content: current > 0
                    ? `Accounts must be at least **${current}** hour(s) old to join.`
                    : 'The account age check is currently **disabled**.',
                flags: MessageFlags.Ephemeral,
            });
        }

        const previous = settings.get(interaction.guildId).minAccountAgeHours ?? DEFAULT_HOURS;
        settings.set(interaction.guildId, { minAccountAgeHours: hours });

        // Read it back from disk to confirm it actually saved
        const saved = settings.get(interaction.guildId).minAccountAgeHours;
        console.log(`[AccountAge] ${interaction.user.tag} changed the limit in ${interaction.guild.name}: ${previous}h -> ${hours}h (saved value: ${saved}h)`);

        await interaction.reply({
            content: hours > 0
                ? `Minimum account age set to **${hours}** hour(s).`
                : 'Account age check **disabled**.',
            flags: MessageFlags.Ephemeral,
        });
    },
};