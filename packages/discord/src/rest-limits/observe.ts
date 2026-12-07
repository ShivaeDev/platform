import { Clock, Effect, HashMap, Ref } from "effect";
import type { Headers } from "effect/http";
import { blockUntil, type initialize } from "#rest-limits/initialize.ts";

export function observe(state: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRestLimits.observe")(function* (route: string, major: string, headers: Headers.Headers) {
		const now = yield* Clock.currentTimeMillis;
		const bucket = headers["x-ratelimit-bucket"];
		yield* Ref.update(state, (limits) => {
			const learned = bucket === undefined ? limits : { ...limits, buckets: HashMap.set(limits.buckets, route, bucket) };
			return headers["x-ratelimit-remaining"] === "0"
				? blockUntil(learned, route, major, now + Number(headers["x-ratelimit-reset-after"] ?? 0) * 1000)
				: learned;
		});
	});
}
