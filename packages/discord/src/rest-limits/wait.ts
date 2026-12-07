import { Clock, Effect, HashMap, Option, Ref } from "effect";
import { bucketKey, type initialize } from "#rest-limits/initialize.ts";

export function wait(state: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRestLimits.wait")(function* (route: string, major: string, global = true) {
		const limits = yield* Ref.get(state);
		const reset = Math.max(
			global ? limits.globalReset : 0,
			Option.getOrElse(HashMap.get(limits.resets, bucketKey(limits, route, major)), () => 0),
		);
		const delay = reset - (yield* Clock.currentTimeMillis);
		if (delay > 0) {
			yield* Effect.sleep(delay);
		}
	});
}
