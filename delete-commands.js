const { REST, Routes } = require('discord.js');
const { clientId, token } = require('./config.json');

const rest = new REST().setToken(token);

(async () => {
	try {
		// Delete global commands
		await rest.put(Routes.applicationCommands(clientId), { body: [] });
		console.log('Global commads deleted.');

		// Delete commands on all servers
		const guilds = await rest.get(Routes.userGuilds());

		for (const guild of guilds) {
			await rest.put(Routes.applicationGuildCommands(clientId, guild.id), { body: [] });
			console.log(`Commands deleted at ${guild.name ?? guild.id} (${guild.id}).`);
		}

		console.log(`Cleared commands at ${guilds.length} guilds.`);
	} catch (error) {
		console.error(error);
		process.exitCode = 1;
	}
})();
