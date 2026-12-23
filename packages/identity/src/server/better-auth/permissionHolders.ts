import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { Permission } from "@shivaedev/access/permission.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { tables } from "#server/better-auth/tables.ts";

const Holder = Schema.Struct({ email: Schema.String, id: Schema.String });

export const permissionHolders = Effect.fn("Identity.permissionHolders")(function* <TRole extends string>(
	{ options, roles }: RoleTables<TRole>,
	permission: Permission,
) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(options);
	return yield* readSql(Holder)`select id, ${sql(user.email)} as email from ${sql(user.table)}
		where ${sql.in(user.role, roles.holders(permission))}`.pipe(Effect.provideService(SqlClient.SqlClient, sql));
});
