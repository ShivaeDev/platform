import { Cause, Effect, Layer } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles } from "#roles.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { AccountHandOvers } from "#server/AccountHandOvers.ts";
import { AccountDeletionPolicy } from "#server/better-auth/AccountDeletionPolicy.ts";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { deleteAccount } from "#server/better-auth/deleteAccount.ts";
import { eraseAccount } from "#server/better-auth/eraseAccount.ts";

// Effect.orDie would forget where the hand-over failed, and a refused statement names no line of the app by itself.
function asDefect(cause: Cause.Cause<unknown>): Cause.Cause<never> {
	return Cause.fromReasons(
		cause.reasons.map((reason) =>
			Cause.isFailReason(reason) ? Cause.makeDieReason(reason.error).annotate(Cause.reasonAnnotations(reason)) : reason,
		),
	);
}

// A hand-over's failure is the application's to fix, so it is reported rather than answered to the person.
export function mountedAccountDeletion(auth: Pick<AuthSchemaDeclaration, "options"> & { readonly roles?: Pick<RoleSet, "holders"> | undefined }) {
	return Layer.effect(AccountDeletion)(
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const reactivity = yield* Reactivity.Reactivity;
			const handOvers = yield* AccountHandOvers;
			const policy = {
				assigners: auth.roles?.holders(AssignRoles) ?? [],
				auth,
				handOver: (userId: string) =>
					Effect.forEach(handOvers, (handOver) => Effect.catchCause(handOver(userId), (cause) => Effect.failCause(asDefect(cause))), {
						discard: true,
					}),
			};
			return AccountDeletion.of({
				delete: (proof) =>
					deleteAccount(proof).pipe(
						Effect.provideService(AccountDeletionPolicy, policy),
						Effect.provideService(SqlClient.SqlClient, sql),
						Effect.provideService(Reactivity.Reactivity, reactivity),
					),
				erase: (user) =>
					eraseAccount(user).pipe(Effect.provideService(AccountDeletionPolicy, policy), Effect.provideService(Reactivity.Reactivity, reactivity)),
			});
		}),
	);
}
