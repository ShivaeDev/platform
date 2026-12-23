import { Effect, Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { memoryStore } from "#memoryStore.ts";
import type { RateLimitOptions } from "#rateLimit.ts";
import { limit, makeLimiter } from "#test/makeLimiter.ts";

export const memory = storyKit({
	around: <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.provide(effect, Layer.fresh(memoryStore)),
	create: () => makeLimiter,
	layer: memoryStore,
	name: "memory rate limits",
	stages: [],
	verbs: (limiter) => ({
		attempt: () => limiter.attempt(),
		attemptAs: (key: string) => limiter.attempt({ ...limit, key }),
		forget: limiter.forget,
		limitTo: (policy: Partial<Pick<RateLimitOptions, "per" | "window">>) => limiter.invalid({ ...limit, ...policy }),
		now: limiter.now,
		passTime: limiter.passTime,
		raceForLastCall: () => limiter.burst(2, { ...limit, per: 1 }),
		request: limiter.request,
		spanNamesOfAttempt: () => limiter.spanNamesOfAttempt(),
		useUpWindow: () => limiter.burst(limit.per, limit),
	}),
});
