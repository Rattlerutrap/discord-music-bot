const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { addToQueue } = require('../../manager');
const { spawn } = require('node:child_process');
const {
	createAudioResource,
	StreamType,
} = require('@discordjs/voice');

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

		const ytdlp = spawn('yt-dlp', ['-f', 'bestaudio', '-o', '-', query], {
			stdio: ['ignore', 'pipe', 'ignore'],
		});

		ytdlp.on('error', (error) => console.error('yt-dlp error:', error));

		const resource = createAudioResource(ytdlp.stdout, {
			inputType: StreamType.Arbitrary,
			inlineVolume: true,
			metadata: { title: query },
		});

		const started = await addToQueue(resource, {
			guildId: interaction.guildId,
			channelId: channel.id,
			adapterCreator: interaction.guild.voiceAdapterCreator,
		});

		await interaction.editReply(
			started ? `Playing: ${query}` : `Added to queue: ${query}`,
		);
	},
};
