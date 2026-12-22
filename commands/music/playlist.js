const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { addToQueue } = require('../../manager');
const { playlists } = require('../../playlists');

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

        if (!playlist) {
            return interaction.editReply('Playlist not found');
        }

        const voiceInfo = {
            guildId: interaction.guildId,
            channelId: channel.id,
            adapterCreator: interaction.guild.voiceAdapterCreator,
        };

        for (const url of playlist) {
            await addToQueue(url, voiceInfo);
        }
        await interaction.editReply(
            `${query} added to queue`,
        );
	},
};