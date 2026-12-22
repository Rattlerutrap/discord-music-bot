const { SlashCommandBuilder } = require('discord.js');
const { reset } = require('../../manager');

module.exports = {
	data: new SlashCommandBuilder().setName('reset').setDescription('Reset bot.'),
	async execute(interaction) {
		reset(interaction.guildId);

		await interaction.reply('Reset');
	},
};