import { ImpactStyle } from "@capacitor/haptics";
import { Effect } from "effect";
import { HapticsPlugin } from "#client/parts/HapticsPlugin.ts";
import { giveHaptics } from "#client/phoneHaptics.ts";

// A phone that does not answer leaves out the tap and nothing else.
export const answerHaptics = Effect.gen(function* () {
	const haptics = yield* HapticsPlugin;
	const fork = Effect.runForkWith(yield* Effect.context());
	function calls(run: () => Promise<void>) {
		fork(Effect.ignore(Effect.tryPromise(run)));
	}
	yield* giveHaptics({
		tap: () => calls(() => haptics.impact({ style: ImpactStyle.Light })),
		vibrate: (duration) => calls(() => haptics.vibrate({ duration })),
	});
});
