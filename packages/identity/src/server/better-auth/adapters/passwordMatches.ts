import type { BetterAuthOptions } from "better-auth";
import { verifyPassword } from "better-auth/crypto";
import { Effect, Redacted } from "effect";
import { providerFailure } from "#server/providerFailure.ts";

// Better Auth's context resolves the verifier the same way, so a custom hash in the options is checked by its own verify.
export function passwordMatches(options: BetterAuthOptions, hash: string, password: Redacted.Redacted<string>) {
	const verify = options.emailAndPassword?.password?.verify ?? verifyPassword;
	return Effect.tryPromise(() => verify({ hash, password: Redacted.value(password) })).pipe(Effect.catch(providerFailure));
}
