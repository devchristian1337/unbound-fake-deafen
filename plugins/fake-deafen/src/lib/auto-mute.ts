/** Cosa serve al mute automatico di Discord. */
export type Microphone = { isMuted(): boolean; toggle(): void };

/**
 * @description Muta davvero il microfono mentre Fake Deafen è attivo e, allo spegnimento, lo riapre solo se era stato
 * il plugin a chiuderlo.
 * @param microphone Legge e commuta il mute reale di Discord.
 */
export function createAutoMute(microphone: Microphone) {
	let mutedByUs = false;
	// Commutazioni nostre di cui Discord deve ancora avvisare, subito o poco dopo.
	let pending = 0;

	function toggle() {
		pending += 1;
		microphone.toggle();
	}

	return {
		/** Chiude il microfono, se è aperto. */
		mute() {
			if (microphone.isMuted()) return;

			mutedByUs = true;
			toggle();
		},
		/** Riporta il microfono com'era prima di `mute`. */
		release() {
			const reopen = mutedByUs && microphone.isMuted();

			mutedByUs = false;
			if (reopen) toggle();
		},
		/** Da chiamare a ogni cambio del mute: se lo fa l'utente, da lì decide lui. */
		onToggled() {
			if (pending > 0) pending -= 1;
			else mutedByUs = false;
		},
	};
}
