import { Effect, type Redacted } from "effect";
import { forgetAttempts, rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { SessionUser } from "#identity.ts";
import { AccountDeletionPolicy } from "#server/better-auth/AccountDeletionPolicy.ts";
import { confirmPassword } from "#server/better-auth/confirmPassword.ts";
import { eraseAccount } from "#server/better-auth/eraseAccount.ts";
import { guardSelfDeletion } from "#server/better-auth/guardSelfDeletion.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";

export const deleteAccount = Effect.fn("Identity.deleteAccount")(function* (password: Redacted.Redacted<string>) {
	const user = yield* SessionUser;
	const { auth } = yield* AccountDeletionPolicy;
	// Better Auth's own budget for its password-checked routes such as /change-email, kept per person rather than per address.
	const attempts = `identity.account.delete:${user.id}`;
	yield* rateLimit({ key: attempts, per: 3, window: "10 seconds" });
	yield* confirmPassword(auth.options, password);
	yield* Effect.gen(function* () {
		yield* lockUserRoles;
		yield* guardSelfDeletion(user.id);
		yield* eraseAccount(user);
		yield* forgetAttempts(attempts);
	}).pipe(transact());
});
