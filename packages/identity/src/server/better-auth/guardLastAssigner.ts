import { Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { AssignRoles, LastRoleAssigner } from "#roles.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { tables } from "#server/better-auth/tables.ts";

// Run under lockUserRoles, after the change has been decided: it refuses a change that leaves no user who can assign roles.
export const guardLastAssigner = Effect.fn("Identity.guardLastAssigner")(function* <TRole extends string>(
	auth: RoleTables<TRole>,
	userId: string,
	currentRole: string | null,
) {
	const access = auth.roles;
	const assigners = access.Role.literals.filter((candidate) => access.hasPermission(candidate, AssignRoles));
	if (!assigners.some((candidate) => candidate === currentRole)) {
		return;
	}
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(auth.options);
	const readHolders = SqlSchema.findAll({
		execute: () => sql`select id from ${sql(user.table)} where ${sql(user.role)} in ${sql.in(assigners)}`,
		Request: Schema.Void,
		Result: Schema.Struct({ id: Schema.String }),
	});
	const holders = yield* readHolders(undefined).pipe(Effect.mapError(() => new AuthUnavailable({ message: "Could not access app users" })));
	if (holders.length === 1) {
		return yield* new LastRoleAssigner({ userId });
	}
});
