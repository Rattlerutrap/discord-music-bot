const {
	createAudioPlayer,
	joinVoiceChannel,
	getVoiceConnection,
	AudioPlayerStatus,
} = require('@discordjs/voice');

let player = null;
let leaveTimer = null;
let guildId = null;
const queue = [];
let voice = null;

function getPlayer(connection, currentGuildId) {
	guildId = currentGuildId;

	if (!player) {
		player = createAudioPlayer();

		player.on('error', (error) => console.error('Audio player error:', error));
		player.on(AudioPlayerStatus.Playing, () => {
			console.log('Playing');
			clearLeaveTime();
		});
		player.on(AudioPlayerStatus.Idle, () => {
			if (queue.length > 0) {
				playNextTrack().catch((error) => console.error('playNextTrack error:', error));
			}
			else {
				setLeaveTime();
			}
		});
	}

	connection.subscribe(player);
	return player;
}

function getExistingPlayer() {
	return player;
}

function clearLeaveTime() {
	clearTimeout(leaveTimer);
	leaveTimer = null;
}

function setLeaveTime() {
	clearLeaveTime();

	leaveTimer = setTimeout(() => {
		leaveTimer = null;
		player = null;

		const connection = getVoiceConnection(guildId);
		if (connection) {
			connection.destroy();
			console.log('Autoexit');
		}
	}, 600_000);
}

async function addToQueue(resource, voiceInfo) {
	queue.push(resource);
	voice = voiceInfo;

	if (!player || player.state.status === AudioPlayerStatus.Idle) {
		clearLeaveTime();
		return playNextTrack();
	}

	return false;
}

async function playNextTrack() {
	const resource = queue.shift();
	if (!resource || !voice) return false;

	const { guildId, channelId, adapterCreator } = voice;

	let connection = getVoiceConnection(guildId);

	if (connection && connection.joinConfig.channelId !== channelId) {
		connection.destroy();
		connection = null;
	}

	if (!connection) {
		connection = joinVoiceChannel({
			channelId,
			guildId,
			adapterCreator,
		});
	}

	const player = getPlayer(connection, guildId);

	player.play(resource);

	return true;
}

function reset(currentGuildId) {
	const targetGuildId = currentGuildId ?? guildId;

	clearLeaveTime();
	queue.length = 0;
	voice = null;

	if (player) {
		player.removeAllListeners();
		player.stop(true);
		player = null;
	}

	if (targetGuildId) {
		const connection = getVoiceConnection(targetGuildId);
		if (connection) connection.destroy();
	}

	guildId = null;
	console.log('Reset');
	return true;
}

function clearQueue() {
    queue.length = 0;
    console.log('Clear queue');

    return true;
}

module.exports = { 
    getPlayer, 
    getExistingPlayer, 
    clearLeaveTime, 
    setLeaveTime, 
    addToQueue,
    reset,
    clearQueue,
};
