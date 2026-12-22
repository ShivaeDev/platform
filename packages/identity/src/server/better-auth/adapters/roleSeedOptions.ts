import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { Effect, Exit } from "effect";
import { redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { authRefusals } from "#authRefusal.ts";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import type { PolicyRuntime } from "#server/better-auth/adapters/hookRuntime.ts";

export function roleSeedOptions<E>(options: BetterAuthOptions, seed: AccountRoleSeed<E> | undefined, runtime: PolicyRuntime): BetterAuthOptions {
	if (seed === undefined) {
		return options;
	}
	const own = options.databaseHooks?.session?.create?.before;
	return {
		...options,
		databaseHooks: {
			...options.databaseHooks,
			session: {
				...options.databaseHooks?.session,
				create: {
					...options.databaseHooks?.session?.create,
					before: async (session, endpoint) => {
						const result = await own?.(session, endpoint);
						if (result === false) {
							return result;
						}
						const userId = typeof result === "object" && typeof result.data.userId === "string" ? result.data.userId : session.userId;
						const exit = await runtime.exitOf(
							seed.onSignIn(userId).pipe(Effect.tapCause((cause) => Effect.logError("Account role seed failed", redactDiagnosticCause(cause)))),
							endpoint?.request?.signal,
						);
						if (Exit.isFailure(exit)) {
							throw new APIError("SERVICE_UNAVAILABLE", { code: authRefusals.roleSeedFailed.wire, message: "Sign-in is temporarily unavailable" });
						}
						return result;
					},
				},
			},
		},
	};
}
