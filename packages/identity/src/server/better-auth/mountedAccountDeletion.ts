import { Effect, Layer } from "effect";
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
				handOver: (userId: string) => Effect.forEach(handOvers, (service) => Effect.orDie(service.handOver(userId)), { discard: true }),
			};
			return AccountDeletion.of({
				delete: (password) =>
					deleteAccount(password).pipe(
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
