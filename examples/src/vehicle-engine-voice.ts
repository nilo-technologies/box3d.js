// Engine sound picker for the vehicle examples: one dropdown with the engine voice presets
// (each car's own engine, the classic synth, or any voice in engineVoices). The rest of the
// sound is fixed at defaultSoundParams in vehicle-audio.ts; to change it, edit the defaults.
// Add it to any page with
//
//   addEngineVoicePicker(gui, audio);

import type GUI from 'lil-gui';
import {
	type EngineVoiceChoice,
	type EngineVoiceName,
	engineVoices,
	type WheeledVehicleAudio,
} from './vehicle-audio';

/** The engine of each example car and matrix car: its cylinder count and the voice 'auto' plays */
export const carEngines: Record<
	string,
	{ cylinders: number; voice: EngineVoiceName }
> = {
	fwd: { cylinders: 4, voice: 'inline4' },
	rwd: { cylinders: 6, voice: 'inline6' },
	awd: { cylinders: 6, voice: 'inline6' },
	offroad: { cylinders: 8, voice: 'v8' },
	sports: { cylinders: 6, voice: 'inline6' },
	rally: { cylinders: 4, voice: 'boxer4' },
	super: { cylinders: 8, voice: 'flatplaneV8' },
	gt86r: { cylinders: 4, voice: 'boxer4' },
	civik: { cylinders: 4, voice: 'inline4' },
	imprezza: { cylinders: 4, voice: 'boxer4' },
	// A single cylinder two stroke fires once a turn, as a twin four stroke does, which is what
	// the count is for. There is no one or two cylinder voice: `inline4` is the nearest, and it
	// fires twice a turn, so the kart's own voice sits an octave above the classic synth.
	kart: { cylinders: 2, voice: 'inline4' },
};

const voiceOptions: Record<string, EngineVoiceChoice> = {
	"Auto (the car's engine)": 'auto',
	'Classic synth': 'classic',
};
for (const [key, voice] of Object.entries(engineVoices)) {
	voiceOptions[voice.title] = key as EngineVoiceName;
}

export function addEngineVoicePicker(
	gui: GUI,
	audio: WheeledVehicleAudio,
): void {
	gui.add(audio.params.engine, 'voice', voiceOptions).name('engine sound');
}
