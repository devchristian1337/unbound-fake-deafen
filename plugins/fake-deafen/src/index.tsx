import { listenToFakeDeafen, restoreMicrophone } from '~/patches/microphone';
import { patchVoiceState, restoreVoiceState } from '~/patches/voice-state';
import { patchVoiceBar } from '~/patches/voice-bar';
import { registerFakeDeafen } from '~/commands';

export function start() {
	listenToFakeDeafen();
	patchVoiceState();
	patchVoiceBar();
	registerFakeDeafen();
}

export function stop() {
	restoreMicrophone();
	restoreVoiceState();
}
