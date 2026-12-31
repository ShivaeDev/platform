import type { BetterAuthOptions } from "better-auth";
import { Effect } from "effect";
import { rateLimitStorage } from "#server/better-auth/adapters/rateLimitStorage.ts";
import { attemptLimits } from "#server/better-auth/attemptLimits.ts";

export const rateLimitOptions = Effect.fnUntraced(function* (declared: BetterAuthOptions["rateLimit"]) {
	return {
		...declared,
		customRules: { ...attemptLimits, ...declared?.customRules },
		customStorage: yield* rateLimitStorage,
		enabled: true,
	};
});
