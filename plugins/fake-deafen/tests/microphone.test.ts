import { flux, metro, startPlugin, stopPlugin, toasts } from '@unbound-app/api/testing';
import { beforeEach, expect, test } from 'bun:test';
import { settings } from '@unbound-app/settings';

let muted: boolean;
let sent: any[][];
const toggle = () => {
	muted = !muted;
	flux.dispatch({ type: 'AUDIO_TOGGLE_SELF_MUTE' } as never);
};

beforeEach(() => {
	muted = false;
	sent = [];
	const socket = { send: (...args: any[]) => void sent.push(args) };

	flux.seed({
		GatewayConnection: { getSocket: () => socket },
		SelectedChannel: { getVoiceChannelId: () => 'c' },
		MediaEngine: { isSelfMute: () => muted, isSelfDeaf: () => false, isVideoEnabled: () => false },
		Channel: { getChannel: () => ({ guild_id: 'g' }) },
	} as never);
	metro.register({ default: { toggleSelfMute: toggle } }, 'actions/AudioActionCreators.tsx');
});

test('chiude il microfono e lo riapre', async () => {
	await startPlugin();
	settings.fakeDeafen = true;
	expect(muted).toBe(true);
	settings.fakeDeafen = false;
	expect(muted).toBe(false);
	expect(sent.at(-1)?.[1]).toMatchObject({ self_mute: false, self_deaf: false });
	await stopPlugin();
});

test('se eri già mutato resti mutato', async () => {
	muted = true;
	await startPlugin();
	settings.fakeDeafen = true;
	settings.fakeDeafen = false;
	expect(muted).toBe(true);
	await stopPlugin();
});

test('se tocchi tu il microfono decidi tu', async () => {
	await startPlugin();
	settings.fakeDeafen = true;
	toggle();
	expect(muted).toBe(false);
	toggle();
	settings.fakeDeafen = false;
	expect(muted).toBe(true);
	await stopPlugin();
});

test('opzione spenta: microfono intatto', async () => {
	settings.muteMicrophone = false;
	await startPlugin();
	settings.fakeDeafen = true;
	expect(muted).toBe(false);
	await stopPlugin();
});

test('entrando in un canale con Fake Deafen già attivo ti muta', async () => {
	settings.fakeDeafen = true;
	await startPlugin();
	expect(muted).toBe(false);
	flux.dispatch({ type: 'VOICE_CHANNEL_SELECT', channelId: 'c' } as never);
	await new Promise((r) => setTimeout(r, 5));
	expect(muted).toBe(true);
	await stopPlugin();
	expect(muted).toBe(false);
});

test('se il mute non riesce avvisa', async () => {
	metro.markMissing('actions/AudioActionCreators.tsx');
	await startPlugin();
	settings.fakeDeafen = true;
	await new Promise((r) => setTimeout(r, 550));
	expect(toasts.shown.map((t: any) => t.key)).toEqual(['MIC_WARNING']);
	await stopPlugin();
});
