import { Effect, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { AssignRoles } from "#roles.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { guardLastAssigner } from "#server/better-auth/guardLastAssigner.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";
import { tables } from "#server/better-auth/tables.ts";
import { heldReactivity } from "#server/heldReactivity.ts";
import { roleKeys, userKeys } from "#users.ts";

const Target = Schema.Struct({ id: Schema.String, role: Schema.NullOr(Schema.String) });

function unavailable() {
	return new AuthUnavailable({ message: "Could not access app users" });
}

export const assignRole = Effect.fn("Identity.assignRole")(function* <TRole extends string>(
	auth: RoleTables<TRole>,
	userId: string,
	role: NoInfer<TRole>,
) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(auth.options);
	return yield* Effect.gen(function* () {
		yield* lockUserRoles;
		const [target] = yield* readSql(Target)`select id, ${sql(user.role)} as role from ${sql(user.table)} where id = ${userId} for update`.pipe(
			Effect.provideService(SqlClient.SqlClient, sql),
			Effect.mapError(unavailable),
		);
		if (target === undefined) {
			return yield* Effect.fail(new NotFound({ message: "This user no longer exists." }));
		}
		if (target.role === role) {
			return false;
		}
		const assigners = auth.roles.holders(AssignRoles);
		if (!assigners.includes(role)) {
			yield* guardLastAssigner(auth.options, assigners, userId, target.role);
		}
		yield* sql`update ${sql(user.table)} set ${sql(user.role)} = ${role}, ${sql(user.updatedAt)} = now() where id = ${userId}`;
		yield* invalidateOnCommit([userKeys.item(userId), roleKeys.item(userId)]);
		return true;
	}).pipe(transact({ onSqlError: unavailable }), Effect.provideServiceEffect(Reactivity.Reactivity, heldReactivity));
});
