import { flux, patcher, storage } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import { applyFakes, type VoicePayload } from '~/lib/voice-payload';

type GatewaySocket = { send(opcode: number, data: unknown, ...rest: unknown[]): unknown };
type GatewayStore = { getSocket?(): GatewaySocket | undefined };
type MediaStore = {
	isSelfMute?(): boolean;
	isSelfDeaf?(): boolean;
	isVideoEnabled?(): boolean;
};
type SelectedStore = { getVoiceChannelId?(): string | null | undefined };
type ChannelStore = { getChannel?(id: string): { guild_id?: string | null } | undefined };

// Opcode "Voice State Update" del gateway Discord.
const VOICE_STATE_UPDATE = 4;

let socket: GatewaySocket | undefined;
let unpatch: (() => void) | undefined;
// Ultimo stato reale inviato da Discord, prima delle modifiche del plugin.
let real: VoicePayload | undefined;

function store<T>(name: string): T {
	return flux.getStore(name) as unknown as T;
}

/**
 * @description Riscrive lo stato vocale in uscita, patchando `send` sul socket di `GatewayConnectionStore`.
 * Audio e microfono locali non vengono toccati.
 */
function patchSocket() {
	const current = store<GatewayStore>('GatewayConnection').getSocket?.();

	if (current && current === socket) return;

	if (typeof current?.send !== 'function') {
		logger.warn('Fake Deafen skipped: Discord moved the gateway socket.');
		return;
	}

	unpatch?.();
	socket = current;
	unpatch = patcher.before(current, 'send', ({ args }) => {
		const [opcode, data, ...rest] = args as [number, VoicePayload | undefined, ...unknown[]];

		if (opcode !== VOICE_STATE_UPDATE || !data) return;

		real = { ...data };

		return [
			opcode,
			applyFakes(data, { deafen: settings.fakeDeafen, mute: settings.fakeMute }),
			...rest,
		];
	});
}

// Stato reale del canale corrente, oppure undefined se non si è in vocale.
function currentState(): VoicePayload | undefined {
	const channelId = store<SelectedStore>('SelectedChannel').getVoiceChannelId?.();

	if (!channelId) return undefined;

	const media = store<MediaStore>('MediaEngine');
	const known = real?.channel_id === channelId ? real : undefined;

	return {
		guild_id: store<ChannelStore>('Channel').getChannel?.(channelId)?.guild_id ?? null,
		channel_id: channelId,
		self_video: media.isVideoEnabled?.() ?? false,
		...known,
		self_mute: media.isSelfMute?.() ?? known?.self_mute ?? false,
		self_deaf: media.isSelfDeaf?.() ?? known?.self_deaf ?? false,
	};
}

/** @description Reinvia lo stato vocale, così la modifica è visibile senza uscire dal canale. */
function resync() {
	const state = currentState();

	if (state) socket?.send(VOICE_STATE_UPDATE, state, false);
}

/**
 * @description Aggancia il socket e reinvia lo stato vocale a ogni cambio di impostazione.
 * `CONNECTION_OPEN` copre l'avvio dell'app e il cambio di account.
 */
export function patchVoiceState() {
	patchSocket();
	flux.onAction('CONNECTION_OPEN', patchSocket);
	storage.onChange(({ store: bucket }) => bucket === addon.id, resync);
	resync();
}

/** @description Rimuove la patch e ripristina lo stato reale agli occhi degli altri. */
export function restoreVoiceState() {
	unpatch?.();
	unpatch = undefined;
	resync();
	socket = undefined;
	real = undefined;
}
