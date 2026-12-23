import type { BetterAuthRateLimitOptions } from "better-auth";
import { Clock, Duration, Effect } from "effect";
import type { SqlClient } from "effect/sql";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";

export const rateLimitStorage = Effect.gen(function* () {
	const run = Effect.runPromiseWith(yield* Effect.context<SqlClient.SqlClient>());
	const storage: NonNullable<BetterAuthRateLimitOptions["customStorage"]> = {
		consume: (key, rule) =>
			run(
				rateLimit({ key: `identity:auth:${key}`, per: rule.max, window: Duration.seconds(rule.window) }).pipe(
					Effect.as({ allowed: true, retryAfter: null }),
					Effect.catchTag("TooManyRequests", (error) =>
						Effect.map(Clock.currentTimeMillis, (now) => ({
							allowed: false,
							retryAfter: Math.max(1, Math.ceil(((error.retryAt ?? now + rule.window * 1000) - now) / 1000)),
						})),
					),
				),
			),
	};
	return storage;
});
