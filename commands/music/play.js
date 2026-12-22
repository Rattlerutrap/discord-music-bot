const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { addToQueue } = require('../../manager');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('play')
		.setDescription('Play track')
		.addStringOption((option) =>
			option.setName('query').setDescription('YT link').setRequired(true),
		),

	async execute(interaction) {
		const channel = interaction.member?.voice?.channel;
		if (!channel) {
			return interaction.reply({
				content: 'Need to be in voice channel',
				flags: MessageFlags.Ephemeral,
			});
		}

		await interaction.deferReply();

		const query = interaction.options.getString('query', true);

		const started = await addToQueue(query, {
			guildId: interaction.guildId,
			channelId: channel.id,
			adapterCreator: interaction.guild.voiceAdapterCreator,
		});

		await interaction.editReply(
			started ? `Playing: ${query}` : `Added to queue: ${query}`,
		);
	},
};
