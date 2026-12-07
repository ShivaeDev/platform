import { Clock, Effect, Ref } from "effect";
import { blockUntil, type initialize } from "#rest-limits/initialize.ts";

export function refuse(state: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRestLimits.refuse")(function* (route: string, major: string, seconds: number, global: boolean) {
		const reset = (yield* Clock.currentTimeMillis) + seconds * 1000;
		yield* Ref.update(state, (limits) =>
			global ? { ...limits, globalReset: Math.max(limits.globalReset, reset) } : blockUntil(limits, route, major, reset),
		);
	});
}
