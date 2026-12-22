const { SlashCommandBuilder } = require('discord.js');
const { clearQueue } = require('../../manager');

module.exports = {
	data: new SlashCommandBuilder().setName('clear').setDescription('Clear queue.'),
	async execute(interaction) {
		clearQueue(interaction.guildId);

		await interaction.reply('Queue cleared.');
	},
};