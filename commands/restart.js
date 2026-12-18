const { SlashCommandBuilder} = require('discord.js');
module.exports = {
    data : new SlashCommandBuilder()
    	.setName('restart')
    	.setDescription('Restarts the bot.'),
    async execute(interaction){
        await interaction.reply('Restarting...');
        process.exit();
    },
};