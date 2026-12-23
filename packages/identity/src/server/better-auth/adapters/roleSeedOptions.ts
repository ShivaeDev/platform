import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { Effect, Exit } from "effect";
import { authRefusals } from "#authRefusal.ts";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { beforeSession } from "#server/better-auth/adapters/beforeSession.ts";
import type { PolicyRuntime } from "#server/better-auth/adapters/hookRuntime.ts";

export function roleSeedOptions<TOptions extends BetterAuthOptions, E>(
	options: TOptions,
	seed: AccountRoleSeed<E> | undefined,
	runtime: PolicyRuntime,
): TOptions {
	if (seed === undefined) {
		return options;
	}
	return beforeSession(options, async (userId, signal) => {
		const exit = await runtime.exitOf(
			seed.onSignIn(userId).pipe(Effect.tapCause((cause) => Effect.logError("Account role seed failed", cause))),
			signal,
		);
		if (Exit.isFailure(exit)) {
			throw new APIError("SERVICE_UNAVAILABLE", { code: authRefusals.roleSeedFailed.wire, message: "Sign-in is temporarily unavailable" });
		}
	});
}
