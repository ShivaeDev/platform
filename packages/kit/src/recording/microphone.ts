import { Data, Effect } from "effect";
import { recorderOn } from "#adapters/recorderOn.ts";
import type { Recorded } from "#Recorded.ts";
import { MicrophoneFailed } from "#recording/MicrophoneFailed.ts";

export class Microphone extends Data.Class<{
	readonly finish: () => void;
	// Undefined once it has stopped. `wasCut` tells that nobody here stopped it, such as when a headset is unplugged.
	readonly level: () => number | undefined;
	readonly recorded: Effect.Effect<Recorded>;
	readonly wasCut: () => boolean;
}> {}

function reasonOf(cause: unknown) {
	if (navigator.mediaDevices === undefined) {
		return "The browser opens a microphone only on a page with https, or on localhost.";
	}
	const name = cause instanceof DOMException ? cause.name : "";
	if (name === "NotAllowedError") {
		return "The microphone is not allowed here. Allow it in the settings of your browser or phone.";
	}
	return name === "NotReadableError" ? "Something else uses the microphone, such as a call." : "There is no microphone to hear you.";
}

function failed(cause: unknown) {
	return new MicrophoneFailed({ cause, message: reasonOf(cause) });
}

// It closes with its scope, also when the browser gives a microphone and then cannot record.
export const openMicrophone = Effect.gen(function* () {
	const stream = yield* Effect.acquireRelease(
		Effect.tryPromise({ catch: failed, try: () => navigator.mediaDevices.getUserMedia({ audio: true }) }),
		(opened) =>
			Effect.sync(() => {
				for (const track of opened.getTracks()) {
					track.stop();
				}
			}),
	);
	const { stop, ...recorder } = yield* Effect.acquireRelease(Effect.try({ catch: failed, try: () => recorderOn(stream) }), ({ finish }) =>
		Effect.sync(finish),
	);
	return new Microphone({ ...recorder, recorded: Effect.promise(stop) });
});
