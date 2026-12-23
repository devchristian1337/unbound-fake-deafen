import { metro, patcher } from '@unbound-app/api';

import { FakeDeafenButton, type ButtonParts } from '~/components/fake-deafen-button';

const BUTTONS = 'modules/voice_panel/native/controls/buttons';
const ICONS = 'design/components/Icon/native/redesign/generated';

// Pulsante (48) più spazio tra i pulsanti (16): quanto occupa il pulsante aggiunto prima di entrare in chiamata.
const ADDED_WIDTH = 64;

type Layout = { key?: string; width?: number };

/**
 * @description Restringe "Join Voice" per fare posto al pulsante, dato che Discord gli assegna tutta la larghezza libera.
 * Patcha il default di `VoicePanelConnectButton.tsx`.
 */
function patchConnectButton() {
	const Connect = metro.findByFilePath(`${BUTTONS}/VoicePanelConnectButton.tsx`);

	if (!Connect) {
		logger.warn('Join button spacing skipped: Discord moved the join button.');
		return;
	}

	patcher.react.before(Connect, 'default', ({ props }) => {
		const layout = (props as { props?: Layout }).props;

		if (typeof layout?.width !== 'number' || layout.width <= ADDED_WIDTH * 2) return;

		return { ...props, props: { ...layout, width: layout.width - ADDED_WIDTH } } as typeof props;
	});
}

/**
 * @description Aggiunge il pulsante Fake Deafen accanto al microfono nella barra di chiamata, patchando `MicButton` di
 * `VoicePanelMicButton.tsx`. Usa il pulsante di Discord `VoicePanelAnimatedButtonWrapper.tsx` e le sue icone.
 */
export function patchVoiceBar() {
	const Mic = metro.findByFilePath(`${BUTTONS}/VoicePanelMicButton.tsx`);
	const Animated = metro.findByFilePath(`${BUTTONS}/VoicePanelAnimatedButtonWrapper.tsx`);
	// Discord tiene ogni icona in un modulo proprio.
	const IconOn = metro.findByFilePath(`${ICONS}/HeadphonesSlashIcon.tsx`);
	const IconOff = metro.findByFilePath(`${ICONS}/HeadphonesIcon.tsx`);

	if (!Mic || !Animated || !IconOn || !IconOff) {
		logger.warn('Voice bar button skipped: Discord moved the voice bar buttons.');
		return;
	}

	patchConnectButton();

	let parts: ButtonParts | undefined;

	patcher.react.after(Mic, 'MicButton', ({ props, result }) => {
		// Letti al primo disegno: all'avvio caricherebbero i moduli in anticipo.
		parts ??= {
			Wrapper: Animated.default,
			IconOn: IconOn.HeadphonesSlashIcon,
			IconOff: IconOff.HeadphonesIcon,
		} as ButtonParts;

		if (!parts.Wrapper || !parts.IconOn || !parts.IconOff) return;

		return (
			<>
				{result}
				<FakeDeafenButton key='fake-deafen' parts={parts} layout={(props as { props?: unknown }).props} />
			</>
		);
	});
}
