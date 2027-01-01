import { Data, Effect } from "effect";
import { recorderOn } from "#adapters/recorderOn.ts";
import type { Recorded } from "#Recorded.ts";
import { MicrophoneFailed } from "#recording/MicrophoneFailed.ts";
import { stopTracks } from "#stopTracks.ts";
import { whyRefused } from "#whyRefused.ts";

export class Microphone extends Data.Class<{
	readonly finish: () => void;
	// Undefined once it has stopped. `wasCut` tells that nobody here stopped it, such as when a headset is unplugged.
	readonly level: () => number | undefined;
	readonly recorded: Effect.Effect<Recorded>;
	readonly wasCut: () => boolean;
}> {}

function failed(cause: unknown) {
	return new MicrophoneFailed({ cause, message: whyRefused(cause, "microphone", "There is no microphone to hear you.") });
}

// It closes with its scope, also when the browser gives a microphone and then cannot record.
export const openMicrophone = Effect.gen(function* () {
	const stream = yield* Effect.acquireRelease(
		Effect.tryPromise({ catch: failed, try: () => navigator.mediaDevices.getUserMedia({ audio: true }) }),
		(opened) => Effect.sync(() => stopTracks(opened)),
	);
	const { stop, ...recorder } = yield* Effect.acquireRelease(Effect.try({ catch: failed, try: () => recorderOn(stream) }), ({ finish }) =>
		Effect.sync(finish),
	);
	return new Microphone({ ...recorder, recorded: Effect.promise(stop) });
});
