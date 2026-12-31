import type { BetterAuthOptions } from "better-auth";
import { Effect } from "effect";
import { rateLimitStorage } from "#server/better-auth/adapters/rateLimitStorage.ts";

// Adding a provider checks the password, so it gets the budget that Better Auth gives its own password checks.
const attemptLimits = {
	"/link-social": { max: 3, window: 10 },
	"/sign-in/anonymous": { max: 5, window: 3600 },
};

export const rateLimitOptions = Effect.fnUntraced(function* (declared: BetterAuthOptions["rateLimit"]) {
	return {
		...declared,
		customRules: { ...attemptLimits, ...declared?.customRules },
		customStorage: yield* rateLimitStorage,
		enabled: true,
	};
});
