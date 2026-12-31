import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { Effect, Exit } from "effect";
import { authRefusals } from "#authRefusal.ts";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import type { PolicyRuntime } from "#server/better-auth/adapters/hookRuntime.ts";

export function roleSeedHooks<E>(seed: AccountRoleSeed<E>, runtime: PolicyRuntime): BetterAuthOptions["databaseHooks"] {
	return {
		session: {
			create: {
				before: async ({ userId }, endpoint) => {
					const exit = await runtime.exitOf(
						seed.onSignIn(userId).pipe(Effect.tapCause((cause) => Effect.logError("Account role seed failed", cause))),
						endpoint?.request?.signal,
					);
					if (Exit.isFailure(exit)) {
						throw new APIError("SERVICE_UNAVAILABLE", { code: authRefusals.roleSeedFailed.wire, message: "Sign-in is temporarily unavailable" });
					}
				},
			},
		},
	};
}
