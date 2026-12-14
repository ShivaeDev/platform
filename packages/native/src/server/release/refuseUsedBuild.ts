import { Effect } from "effect";
import { refuse } from "#server/release/Refused.ts";

// A store takes a build number once, and phones only update to a higher one.
export const refuseUsedBuild = Effect.fn("Native.refuseUsedBuild")(function* (store: string, build: number, highest: number) {
	if (build <= highest) {
		return yield* refuse(`Choose --build ${highest + 1} or higher; ${store} already has build ${highest}`);
	}
});
