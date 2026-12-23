import { settings } from '@unbound-app/settings';
import { commands } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';

/** @description Registra `/fakedeafen`, che attiva o disattiva Fake Deafen. */
export function registerFakeDeafen() {
	commands.register({
		fakedeafen: {
			description: 'COMMAND_DESC',
			execute: () => {
				settings.fakeDeafen = !settings.fakeDeafen;

				return {
					ephemeral: true,
					content: settings.fakeDeafen ? messages.TURNED_ON : messages.TURNED_OFF,
				};
			},
		},
	});
}
