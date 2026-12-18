const { SlashCommandBuilder} = require('discord.js');
module.exports = {
	data: new SlashCommandBuilder()
		.setName('spammers')
		.setDescription('Displays a list of potential spammers.'),
	async execute(interaction){
 	  	const myJson = {};
		myJson.myMap = mapToObj(inviteCounter);
		myJson.myString = myString;
		const json = JSON.stringify(myJson);
        console.log(myJson);
	},
};