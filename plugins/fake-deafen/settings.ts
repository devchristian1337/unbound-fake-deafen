import { defineSettings, setting } from '@unbound-app/settings/schema';

export default defineSettings({
	fakeDeafen: setting.boolean({
		default: false,
		title: 'FAKE_DEAFEN',
		subtitle: 'FAKE_DEAFEN_SUBTITLE',
	}),
	muteMicrophone: setting.boolean({
		default: true,
		title: 'MUTE_MICROPHONE',
		subtitle: 'MUTE_MICROPHONE_SUBTITLE',
	}),
	fakeMute: setting.boolean({
		default: false,
		title: 'FAKE_MUTE',
		subtitle: 'FAKE_MUTE_SUBTITLE',
	}),
	micWarning: setting.notice({
		title: 'MIC_WARNING',
		subtitle: 'MIC_WARNING_SUBTITLE',
		tone: 'warning',
		visibleWhen: (settings) => (settings.fakeDeafen && !settings.muteMicrophone) || settings.fakeMute,
	}),
});
