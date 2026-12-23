import { flux, logs, metro, render, startPlugin, stopPlugin, toasts } from '@unbound-app/api/testing';
import { beforeEach, expect, test } from 'bun:test';
import { settings } from '@unbound-app/settings';

const DIR = 'modules/voice_panel/native/controls/buttons';
const ICONS = 'design/components/Icon/native/redesign/generated';
let sent: unknown[][];
let Mic: Record<string, any>;
let Connect: Record<string, any>;

beforeEach(() => {
	sent = [];
	const socket = { send: (...args: unknown[]) => void sent.push(args) };

	flux.seed({
		GatewayConnection: { getSocket: () => socket },
		SelectedChannel: { getVoiceChannelId: () => 'c' },
		MediaEngine: { isSelfMute: () => true, isSelfDeaf: () => false, isVideoEnabled: () => false },
		Channel: { getChannel: () => ({ guild_id: 'g' }) },
	} as never);
	function Wrapper({ children }: any) { return children; }
	function OriginalMic() { return null; }
	function HeadphonesIcon() { return null; }
	function HeadphonesSlashIcon() { return null; }

	Mic = { MicButton: () => <OriginalMic />, PTTButton: () => null };
	Connect = { default: function ConnectButton(p: any) { return <Wrapper {...p} />; } };
	metro.register(Connect, `${DIR}/VoicePanelConnectButton.tsx`);
	metro.register(Mic, `${DIR}/VoicePanelMicButton.tsx`);
	metro.register({ default: Wrapper }, `${DIR}/VoicePanelAnimatedButtonWrapper.tsx`);
	// Come in Discord: un modulo per icona.
	metro.register({ HeadphonesIcon }, `${ICONS}/HeadphonesIcon.tsx`);
	metro.register({ HeadphonesSlashIcon }, `${ICONS}/HeadphonesSlashIcon.tsx`);
});

test('il pulsante appare accanto al microfono e commuta lo stato', async () => {
	await startPlugin();
	const size = { width: 48, height: 48 };
	const view = render(<Mic.MicButton props={size} />);

	expect(view.findAll('OriginalMic')).toHaveLength(1);
	expect(view.find('Wrapper').props.props).toEqual(size);
	expect(view.findAll('HeadphonesIcon')).toHaveLength(1);

	view.act(() => (view.find('Wrapper').props as any).onPress());
	expect(settings.fakeDeafen).toBe(true);
	expect(view.findAll('HeadphonesSlashIcon')).toHaveLength(1);
	expect((sent.at(-1)?.[1] as any).self_deaf).toBe(true);

	view.act(() => (view.find('Wrapper').props as any).onPress());
	expect(view.findAll('HeadphonesIcon')).toHaveLength(1);
	expect((sent.at(-1)?.[1] as any).self_deaf).toBe(false);
	expect(logs.entries.filter((l) => l.level !== 'log' && l.level !== 'info')).toEqual([]);
	expect(toasts.shown.map((t: any) => t.key)).toEqual(['TURNED_ON', 'TURNED_OFF']);
	view.unmount();
	await stopPlugin();
});

test('se Discord sposta i moduli il resto funziona', async () => {
	metro.markMissing(`${DIR}/VoicePanelMicButton.tsx`);
	await startPlugin();
	expect(logs.entries.some((l) => l.level === 'warn')).toBe(true);
	settings.fakeDeafen = true;
	expect((sent.at(-1)?.[1] as any).self_deaf).toBe(true);
	await stopPlugin();
});

test('Join Voice lascia posto al pulsante', async () => {
	await startPlugin();
	const view = render(<Connect.default props={{ key: 'disconnected-connect', width: 281, height: 48 }} />);

	expect(view.find('Wrapper').props.props).toMatchObject({ width: 217, height: 48 });
	view.unmount();
	await stopPlugin();
});
