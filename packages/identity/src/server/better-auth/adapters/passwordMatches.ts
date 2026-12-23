import type { BetterAuthOptions } from "better-auth";
import { verifyPassword } from "better-auth/crypto";
import { Redacted } from "effect";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";

// Better Auth's context resolves the verifier the same way, so a custom hash in the options is checked by its own verify.
export function passwordMatches(options: BetterAuthOptions, hash: string, password: Redacted.Redacted<string>) {
	const verify = options.emailAndPassword?.password?.verify ?? verifyPassword;
	return fromStorage(() => verify({ hash, password: Redacted.value(password) }));
}
