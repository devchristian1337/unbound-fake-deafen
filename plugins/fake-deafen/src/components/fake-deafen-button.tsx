import type { ComponentType, ReactNode } from 'react';
import { settings, useSetting } from '@unbound-app/settings';
import { messages } from '@unbound-app/i18n';
import { toasts } from '@unbound-app/api';

type IconProps = { size?: string; color?: string };

export type WrapperProps = {
	props?: unknown;
	style?: unknown;
	accessibilityLabel?: string;
	onPress?: () => void;
	children?: ReactNode;
};

/** I componenti di Discord usati dal pulsante. */
export type ButtonParts = {
	Wrapper: ComponentType<WrapperProps>;
	IconOn: ComponentType<IconProps>;
	IconOff: ComponentType<IconProps>;
};

type Props = {
	parts: ButtonParts;
	/** Le dimensioni che Discord assegna ai pulsanti della barra. */
	layout?: unknown;
};

const ACTIVE = { backgroundColor: 'rgba(218, 62, 68, 0.25)' };

// Commuta e avvisa. Lo stesso id fa sostituire l'avviso precedente invece di accumularli.
function toggle() {
	settings.fakeDeafen = !settings.fakeDeafen;

	const options = { id: 'fake-deafen', duration: 2000 };

	if (settings.fakeDeafen) {
		toasts.info('TURNED_ON', { ...options, icon: 'HeadphonesSlashIcon' });
	} else {
		toasts.info('TURNED_OFF', { ...options, icon: 'HeadphonesIcon' });
	}
}

/** @description Pulsante cuffie della barra di chiamata: sbarrato e rosso quando Fake Deafen è attivo. */
export function FakeDeafenButton({ parts: { Wrapper, IconOn, IconOff }, layout }: Props) {
	const active = useSetting('fakeDeafen');

	return (
		<Wrapper
			props={layout}
			style={active ? ACTIVE : undefined}
			accessibilityLabel={active ? messages.TURN_OFF : messages.TURN_ON}
			onPress={toggle}
		>
			{active ? <IconOn size='md' color='#f0656b' /> : <IconOff size='md' color='#ffffff' />}
		</Wrapper>
	);
}
