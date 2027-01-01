import type { BetterAuthOptions } from "better-auth";
import { Effect } from "effect";
import { ASK_CODE_PATH, USE_CODE_PATH } from "#mailedCode.ts";
import { rateLimitStorage } from "#server/better-auth/adapters/rateLimitStorage.ts";

// Adding a provider checks the password, so it gets the budget that Better Auth gives its own password checks.
// A whole club signs in from one network on the evening when somebody shows them the app.
const attemptLimits = {
	[ASK_CODE_PATH]: { max: 30, window: 3600 },
	[USE_CODE_PATH]: { max: 100, window: 3600 },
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
