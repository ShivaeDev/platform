import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { guardLastAssigner, undeletableRoles } from "#server/better-auth/guardLastAssigner.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";
import { tables } from "#server/better-auth/tables.ts";

const Target = Schema.Struct({ email: Schema.String, id: Schema.String, role: Schema.NullOr(Schema.String) });

function unavailable() {
	return new AuthUnavailable({ message: "Could not delete the user" });
}

export const deleteUser = Effect.fn("Identity.deleteUser")(function* <TRole extends string>(auth: RoleTables<TRole>, userId: string) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const deletion = yield* AccountDeletion;
	const { user } = tables(auth.options);
	yield* Effect.gen(function* () {
		yield* lockUserRoles;
		const [target] = yield* readSql(Target)`
			select id, ${sql(user.email)} as email, ${sql(user.role)} as role from ${sql(user.table)} where id = ${userId} for update`.pipe(
			Effect.provideService(SqlClient.SqlClient, sql),
			Effect.mapError(unavailable),
		);
		if (target === undefined) {
			return yield* new NotFound({ message: "This user no longer exists." });
		}
		yield* guardLastAssigner(auth.options, undeletableRoles(auth.roles), userId, target.role);
		yield* deletion.erase(target).pipe(Effect.catchTag("SchemaError", () => Effect.fail(unavailable())));
	}).pipe(transact({ onSqlError: unavailable }));
});
