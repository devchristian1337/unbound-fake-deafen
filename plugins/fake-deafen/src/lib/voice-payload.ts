/** Lo stato vocale che Discord invia al gateway (opcode 4). */
export type VoicePayload = {
	guild_id?: string | null;
	channel_id?: string | null;
	self_mute?: boolean;
	self_deaf?: boolean;
	[key: string]: unknown;
};

/** Quali stati simulare. */
export type Fakes = { deafen: boolean; mute: boolean };

/**
 * @description Applica gli stati simulati a una copia dello stato vocale, senza toccare l'originale.
 * @param payload Lo stato reale inviato da Discord.
 * @param fakes Gli stati da simulare.
 * @returns Lo stato da mostrare agli altri.
 */
export function applyFakes(payload: VoicePayload, fakes: Fakes): VoicePayload {
	// Uscita dal canale: non c'è nulla da simulare.
	if (!payload.channel_id) return payload;

	return {
		...payload,
		self_mute: Boolean(payload.self_mute) || fakes.mute || fakes.deafen,
		self_deaf: Boolean(payload.self_deaf) || fakes.deafen,
	};
}
