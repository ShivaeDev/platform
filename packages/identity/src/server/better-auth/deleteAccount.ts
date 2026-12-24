import { Effect } from "effect";
import { forgetAttempts, rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { SessionUser } from "#identity.ts";
import type { DeletionProof } from "#server/AccountDeletion.ts";
import { AccountDeletionPolicy } from "#server/better-auth/AccountDeletionPolicy.ts";
import { confirmDeletion } from "#server/better-auth/confirmDeletion.ts";
import { eraseAccount } from "#server/better-auth/eraseAccount.ts";
import { guardSelfDeletion } from "#server/better-auth/guardSelfDeletion.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";

export const deleteAccount = Effect.fn("Identity.deleteAccount")(function* (proof: DeletionProof) {
	const user = yield* SessionUser;
	const { auth } = yield* AccountDeletionPolicy;
	// Better Auth's own budget for its password-checked routes such as /change-email, kept per person rather than per address.
	const attempts = `identity.account.delete:${user.id}`;
	yield* rateLimit({ key: attempts, per: 3, window: "10 seconds" });
	yield* confirmDeletion(auth.options, proof);
	yield* Effect.gen(function* () {
		yield* lockUserRoles;
		yield* guardSelfDeletion(user.id);
		yield* eraseAccount(user);
		yield* forgetAttempts(attempts);
	}).pipe(transact());
});
