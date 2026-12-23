import { Clock, Effect, HashMap, Option, Ref } from "effect";
import type { Headers } from "effect/http";

interface RestLimits {
	// Discord names the shared bucket behind a route only in a response header, so the first answer teaches the route its bucket.
	readonly buckets: HashMap.HashMap<string, string>;
	readonly globalReset: number;
	readonly resets: HashMap.HashMap<string, number>;
}

function bucketKey(limits: RestLimits, route: string, major: string) {
	return `${Option.getOrElse(HashMap.get(limits.buckets, route), () => route)}:${major}`;
}

function blockUntil(limits: RestLimits, route: string, major: string, reset: number): RestLimits {
	return { ...limits, resets: HashMap.set(limits.resets, bucketKey(limits, route, major), reset) };
}

export const restLimits = Effect.gen(function* () {
	const state = yield* Ref.make<RestLimits>({ buckets: HashMap.empty(), globalReset: 0, resets: HashMap.empty() });
	return {
		observe: Effect.fn("DiscordRest.observe")(function* (route: string, major: string, headers: Headers.Headers) {
			const now = yield* Clock.currentTimeMillis;
			const bucket = headers["x-ratelimit-bucket"];
			yield* Ref.update(state, (limits) => {
				const learned = bucket === undefined ? limits : { ...limits, buckets: HashMap.set(limits.buckets, route, bucket) };
				return headers["x-ratelimit-remaining"] === "0"
					? blockUntil(learned, route, major, now + Number(headers["x-ratelimit-reset-after"] ?? 0) * 1000)
					: learned;
			});
		}),
		refuse: Effect.fn("DiscordRest.refuse")(function* (route: string, major: string, seconds: number, global: boolean) {
			const reset = (yield* Clock.currentTimeMillis) + seconds * 1000;
			yield* Ref.update(state, (limits) =>
				global ? { ...limits, globalReset: Math.max(limits.globalReset, reset) } : blockUntil(limits, route, major, reset),
			);
		}),
		wait: Effect.fn("DiscordRest.wait")(function* (route: string, major: string, global = true) {
			const limits = yield* Ref.get(state);
			const reset = Math.max(
				global ? limits.globalReset : 0,
				Option.getOrElse(HashMap.get(limits.resets, bucketKey(limits, route, major)), () => 0),
			);
			const delay = reset - (yield* Clock.currentTimeMillis);
			if (delay > 0) {
				yield* Effect.sleep(delay);
			}
		}),
	};
});
