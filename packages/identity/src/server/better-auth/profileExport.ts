import type { BetterAuthOptions } from "better-auth";
import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { authTable } from "#server/better-auth/tables.ts";

const Timestamps = { createdAt: Schema.DateTimeUtcFromDate, updatedAt: Schema.DateTimeUtcFromDate };
const User = Schema.Struct({
	...Timestamps,
	email: Schema.String,
	emailVerified: Schema.Boolean,
	id: Schema.String,
	image: Schema.NullOr(Schema.String),
	name: Schema.String,
});
const Account = Schema.Struct({ ...Timestamps, accountId: Schema.String, id: Schema.String, providerId: Schema.String, userId: Schema.String });
const Session = Schema.Struct({
	...Timestamps,
	expiresAt: Schema.DateTimeUtcFromDate,
	id: Schema.String,
	ipAddress: Schema.NullOr(Schema.String),
	userAgent: Schema.NullOr(Schema.String),
	userId: Schema.String,
});

// Selects each field it exports, so passwords and provider or session tokens stay out of a person's export.
export function profileExport(options: Omit<BetterAuthOptions, "database">, schema: string) {
	return Effect.fn("Identity.profileExport")(function* (userId: string) {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		function read<TFields extends Schema.Struct.Fields>(model: string, row: Schema.Struct<TFields>, owner: string) {
			const { column, table } = authTable(options, model);
			const columns = sql.csv(Object.keys(row.fields).map((name) => sql`${sql(column(name))} as ${sql(name)}`));
			return readSql(row)`select ${columns} from ${sql(`${schema}.${table}`)} where ${sql(column(owner))} = ${userId} order by id`.pipe(
				Effect.provideService(SqlClient.SqlClient, sql),
			);
		}
		const users = yield* read("user", User, "id");
		const accounts = yield* read("account", Account, "userId");
		const sessions = yield* read("session", Session, "userId");
		return { accounts, sessions, users };
	});
}
