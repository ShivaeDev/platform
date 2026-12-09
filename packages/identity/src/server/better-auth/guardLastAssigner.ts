import { Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { AssignRoles, LastRoleAssigner } from "#roles.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { type AuthTableOptions, tables } from "#server/better-auth/tables.ts";

// Run under lockUserRoles, after the change has been decided: it refuses a change that leaves no user who can assign roles.
export function assignerRoles<TRole extends string>(roles: RoleTables<TRole>["roles"]): readonly string[] {
	return roles.Role.literals.filter((candidate) => hasPermission(roles.grants(candidate), AssignRoles));
}

export const guardLastAssigner = Effect.fn("Identity.guardLastAssigner")(function* (
	options: AuthTableOptions | undefined,
	assigners: readonly string[],
	userId: string,
	currentRole: string | null,
) {
	if (!assigners.some((candidate) => candidate === currentRole)) {
		return;
	}
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(options);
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
