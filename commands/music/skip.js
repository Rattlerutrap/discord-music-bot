const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { getExistingPlayer } = require('../../manager');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('skip')
		.setDescription('Skip track'),

	async execute(interaction) {
		const userChannel = interaction.member?.voice?.channel;
		if (!userChannel) {
			return interaction.reply({
				content: 'Need to be in voice channel',
				flags: MessageFlags.Ephemeral,
			});
		}

		const botChannel = interaction.guild.members.me?.voice?.channel;
		if (!botChannel || botChannel.id !== userChannel.id) {
			return interaction.reply({
				content: 'Different channels',
				flags: MessageFlags.Ephemeral,
			});
		}

		const player = getExistingPlayer();
		if (!player) {
			return interaction.reply({
				content: 'Nothing is playing',
				flags: MessageFlags.Ephemeral,
			});
		}

		player.stop();

		await interaction.reply('Skipped');
	},
};
