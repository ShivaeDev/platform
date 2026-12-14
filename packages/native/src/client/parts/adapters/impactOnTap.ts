import { ImpactStyle } from "@capacitor/haptics";
import { Effect } from "effect";
import { giveTaps } from "#client/lightTap.ts";
import { HapticsPlugin } from "#client/parts/HapticsPlugin.ts";

const impact = Effect.gen(function* () {
	const haptics = yield* HapticsPlugin;
	yield* Effect.tryPromise(() => haptics.impact({ style: ImpactStyle.Light }));
}).pipe(Effect.ignore);

export const impactOnTap = Effect.gen(function* () {
	const fork = Effect.runForkWith(yield* Effect.context());
	yield* giveTaps(() => void fork(impact));
});
