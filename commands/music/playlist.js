const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { addToQueue } = require('../../manager');
const { spawn } = require('node:child_process');
const { playlists } = require('../../playlists');
const {
	createAudioResource,
	StreamType,
} = require('@discordjs/voice');

module.exports = {
	data: new SlashCommandBuilder()
    .setName('playlist')
    .setDescription('Plays a playlist from list.')
    .addStringOption((option) =>
		option
			.setName('playlist')
			.setDescription('The playlist')
			.setRequired(true)
			.addChoices(
				...[...playlists.keys()].map((name) => ({ name, value: name }))
			),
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

        const query = interaction.options.getString('playlist', true);

        const playlist = playlists.get(query);

        for (const url of playlist) {
            const ytdlp = spawn('yt-dlp', ['-f', 'bestaudio', '-o', '-', url], {
			    stdio: ['ignore', 'pipe', 'ignore'],
		    });
            ytdlp.on('error', (error) => console.error('yt-dlp error:', error));

            const resource = createAudioResource(ytdlp.stdout, {
                inputType: StreamType.Arbitrary,
                inlineVolume: true,
                metadata: { title: url },
            });

            await addToQueue(resource, {
                guildId: interaction.guildId,
                channelId: channel.id,
                adapterCreator: interaction.guild.voiceAdapterCreator,
            });
        }
        await interaction.editReply(
            `${query} added to queue`,
        );
	},
};