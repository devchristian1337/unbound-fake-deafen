import { flux, metro, storage, toasts } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import { createAutoMute } from '~/lib/auto-mute';

type AudioActions = { toggleSelfMute?(): unknown };
type MediaStore = { isSelfMute(): boolean };

let release: (() => void) | undefined;

/**
 * @description Muta il microfono mentre Fake Deafen è attivo, con `toggleSelfMute` di `AudioActionCreators`, lo stesso
 * comando del pulsante di Discord. Va avviato prima di `patchVoiceState`, che reinvia lo stato già aggiornato.
 */
export function listenToFakeDeafen() {
	const Audio = metro.findByFilePath('actions/AudioActionCreators.tsx');

	if (!Audio) logger.warn('Automatic mute skipped: Discord moved toggleSelfMute.');

	const isMuted = () => (flux.getStore('MediaEngine') as unknown as MediaStore).isSelfMute();

	const autoMute = createAutoMute({
		isMuted,
		toggle: () => void (Audio?.default as AudioActions | undefined)?.toggleSelfMute?.(),
	});

	const wanted = () => settings.fakeDeafen && settings.muteMicrophone;

	function update() {
		if (!wanted()) {
			autoMute.release();
			return;
		}
		if (isMuted()) return;

		autoMute.mute();
		// Credersi mutati con il microfono aperto è peggio di un errore: se il mute non riesce, avvisa.
		setTimeout(() => {
			if (wanted() && !isMuted()) toasts.warning('MIC_WARNING', { id: 'fake-deafen-mic' });
		}, 500);
	}

	release = autoMute.release;
	flux.onAction('AUDIO_TOGGLE_SELF_MUTE', autoMute.onToggled);
	storage.onChange(
		({ store, key }) =>
			store === addon.id && (key === null || key === 'fakeDeafen' || key === 'muteMicrophone'),
		update,
	);
	// Entrando in un canale con Fake Deafen già attivo. Rimandato: qui Discord sta ancora gestendo l'azione.
	flux.onAction('VOICE_CHANNEL_SELECT', (action) => {
		if ((action as { channelId?: string | null }).channelId && settings.fakeDeafen)
			setTimeout(update, 0);
	});
}

/** @description Riapre il microfono, se lo aveva chiuso il plugin. */
export function restoreMicrophone() {
	release?.();
	release = undefined;
}
