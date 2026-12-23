import { Effect, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { guardLastAssigner, undeletableRoles } from "#server/better-auth/guardLastAssigner.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";
import { tables } from "#server/better-auth/tables.ts";

function unavailable() {
	return new AuthUnavailable({ message: "Could not delete the user" });
}

export const deleteUser = Effect.fn("Identity.deleteUser")(function* <TRole extends string>(auth: RoleTables<TRole>, userId: string) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const deletion = yield* AccountDeletion;
	const { user } = tables(auth.options);
	const readTarget = SqlSchema.findOneOption({
		execute: (id) => sql`select id, ${sql(user.email)} as email, ${sql(user.role)} as role from ${sql(user.table)} where id = ${id} for update`,
		Request: Schema.String,
		Result: Schema.Struct({ email: Schema.String, id: Schema.String, role: Schema.NullOr(Schema.String) }),
	});
	yield* Effect.gen(function* () {
		yield* lockUserRoles;
		const target = yield* readTarget(userId).pipe(Effect.mapError(unavailable));
		if (Option.isNone(target)) {
			return yield* new NotFound({ message: "This user no longer exists." });
		}
		yield* guardLastAssigner(auth.options, undeletableRoles(auth.roles), userId, target.value.role);
		yield* deletion.erase(target.value).pipe(Effect.catchTag("SchemaError", () => Effect.fail(unavailable())));
	}).pipe(transact({ onSqlError: unavailable }));
});
