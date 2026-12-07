import { Effect } from "effect";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { invalidateOnCommit } from "@shivaedev/sql/transact.ts";
import { AccountDeletionPolicy } from "#server/better-auth/AccountDeletionPolicy.ts";
import { accountData } from "#server/better-auth/accountData.ts";
import { evictCachedAccount } from "#server/better-auth/adapters/evictCachedAccount.ts";
import { deleteUserRows } from "#server/better-auth/deleteUserRows.ts";
import { sessionKeys } from "#signedInSessions.ts";
import { roleKeys, userKeys } from "#users.ts";

// Both a person deleting their own account and an admin deleting a user run this inside their own transaction, so either one
// rolls back every step with the rest of its writes.
// An erase that cannot run is the operator's to fix, so its failure is reported with its tables rather than answered to the caller.
// Cached sessions are evicted last, so a failed eviction deletes nothing and a failed commit only signs the person out.
export const eraseAccount = Effect.fn("Identity.eraseAccount")(function* (user: { readonly email: string; readonly id: string }) {
	const { auth, handOver } = yield* AccountDeletionPolicy;
	yield* handOver(user.id);
	yield* accountData(auth)
		.eraseOwnedRows(user.id)
		.pipe(Effect.catchTags({ OwnedModelsUncollected: Effect.die, OwnedTableCycle: Effect.die, UncoveredUserColumns: Effect.die }));
	yield* deleteUserRows(auth.options, user);
	yield* evictCachedAccount(auth.options, user);
	yield* invalidateOnCommit(invalidationKeys([userKeys.item(user.id), roleKeys.item(user.id), sessionKeys.list]));
});
