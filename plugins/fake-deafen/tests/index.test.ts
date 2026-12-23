import { commands, flux, logs, startPlugin, stopPlugin } from '@unbound-app/api/testing';
import { beforeEach, describe, expect, test } from 'bun:test';
import { settings } from '@unbound-app/settings';

let sent: unknown[][];
let channel: string | null;

class Socket {
	send(...args: unknown[]) {
		sent.push(args);
	}
}

const real = { guild_id: 'g', channel_id: 'c', self_mute: false, self_deaf: false, flags: 2 };
let socket: Socket;

beforeEach(() => {
	sent = [];
	channel = null;
	socket = new Socket();
	flux.seed({
		GatewayConnection: { getSocket: () => socket },
		SelectedChannel: { getVoiceChannelId: () => channel },
		MediaEngine: { isSelfMute: () => false, isSelfDeaf: () => false, isVideoEnabled: () => false },
		Channel: { getChannel: () => ({ guild_id: 'g' }) },
	} as never);
});

describe('fake deafen', () => {
	test('spento non altera nulla', async () => {
		await startPlugin();
		socket.send(4, real, false);
		socket.send(1, 42);
		expect(sent).toEqual([[4, real, false], [1, 42]]);
		await stopPlugin();
	});

	test('acceso riscrive solo opcode 4 e non muta l originale', async () => {
		settings.fakeDeafen = true;
		await startPlugin();
		const data = { ...real };
		socket.send(4, data, false);
		expect(sent[0]).toEqual([4, { ...real, self_mute: true, self_deaf: true }, false]);
		expect(data).toEqual(real);
		await stopPlugin();
	});

	test('cambio in chiamata reinvia, stop ripristina', async () => {
		await startPlugin();
		socket.send(4, real, false);
		channel = 'c';
		await commands.run('fakedeafen');
		expect(sent.at(-1)).toEqual([4, { ...real, self_video: false, self_mute: true, self_deaf: true }, false]);
		await stopPlugin();
		expect(sent.at(-1)).toEqual([4, { ...real, self_video: false }, false]);
	});

	test('fuori dal vocale non invia nulla (nessun rientro nel canale)', async () => {
		await startPlugin();
		socket.send(4, real, false);
		sent = [];
		settings.fakeDeafen = true;
		await stopPlugin();
		expect(sent).toEqual([]);
	});

	test('avviso se il socket manca', async () => {
		flux.seed({ GatewayConnection: { getSocket: () => undefined } } as never);
		await startPlugin();
		expect(logs.entries.some((l) => l.level === 'warn')).toBe(true);
		await stopPlugin();
	});
});
