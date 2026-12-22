const { spawn } = require('node:child_process');
const {
	createAudioPlayer,
	createAudioResource,
	StreamType,
	joinVoiceChannel,
	getVoiceConnection,
	AudioPlayerStatus,
} = require('@discordjs/voice');

let player = null;
let leaveTimer = null;
let guildId = null;
const queue = [];
let voice = null;
let currentTrack = null;
let nextTrack = null;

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
			killTrack(currentTrack);
			currentTrack = null;

			if (nextTrack || queue.length > 0) {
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
		killTrack(currentTrack);
		currentTrack = null;

		const connection = getVoiceConnection(guildId);
		if (connection) {
			connection.destroy();
			console.log('Autoexit');
		}
	}, 600_000);
}

function spawnTrack(query) {
	const ytdlp = spawn('yt-dlp', ['-f', 'bestaudio', '-o', '-', query], {
		stdio: ['ignore', 'pipe', 'ignore'],
	});

	ytdlp.on('error', (error) => console.error('yt-dlp error:', error));

	const resource = createAudioResource(ytdlp.stdout, {
		inputType: StreamType.Arbitrary,
		inlineVolume: true,
		metadata: { title: query },
	});

	return { process: ytdlp, resource };
}

function killTrack(track) {
	if (!track) return;

	track.resource.playStream.destroy();
	track.process.stdout?.destroy();
	track.process.kill();
}

function prepareNextTrack() {
	if (nextTrack || queue.length === 0) return;

	const query = queue.shift();
	nextTrack = spawnTrack(query);
}

async function addToQueue(query, voiceInfo) {
	queue.push(query);
	voice = voiceInfo;

	if (!player || player.state.status === AudioPlayerStatus.Idle) {
		clearLeaveTime();
		return playNextTrack();
	}

	prepareNextTrack();
	return false;
}

async function playNextTrack() {
	if (!voice || (!nextTrack && queue.length === 0)) return false;

	killTrack(currentTrack);
	currentTrack = null;

	let track = nextTrack;
	nextTrack = null;

	if (!track) {
		const query = queue.shift();
		track = spawnTrack(query);
	}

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

	currentTrack = track;
	player.play(track.resource);

	prepareNextTrack();

	return true;
}

function reset(currentGuildId) {
	const targetGuildId = currentGuildId ?? guildId;

	clearLeaveTime();
	queue.length = 0;
	voice = null;

	killTrack(currentTrack);
	currentTrack = null;
	killTrack(nextTrack);
	nextTrack = null;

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

	killTrack(nextTrack);
	nextTrack = null;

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
