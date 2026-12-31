import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, type Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { postgresTestUrl } from "#server/adapters/postgresTestUrl.ts";

export const testDatabase = postgresTestUrl("PLATFORM_TEST_SQL_TEST_DATABASE_URL");

export const adminUrl = testDatabase.url;

export const itemsDatabase = {
	fixtures: Effect.flatMap(SqlClient.SqlClient, (sql) => sql`insert into items values (1, 'seed')`),
	migrations: {
		loader: Migrator.fromRecord({
			"1_create_items": Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`create table items (id integer primary key, value text not null)`;
			}),
		}),
	},
	url: adminUrl,
};

export const items = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* sql<{ value: string }>`select value from items order by id`;
	return rows.map(({ value }) => value);
});

export const itemValue = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const [row] = yield* sql<{ value: string }>`select value from items where id = 1`;
	return row?.value;
});

export function writeItem(value: string) {
	return Effect.flatMap(SqlClient.SqlClient, (sql) => Effect.asVoid(sql`update items set value = ${value} where id = 1`));
}

export function throughAnotherConnection<A, E, R>(url: Redacted.Redacted<string>, effect: Effect.Effect<A, E, R>) {
	return Effect.flatMap(PgClient.makeClient({ url }), (client) => Effect.provideService(effect, SqlClient.SqlClient, client));
}

export const currentDatabase = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const [row] = yield* sql<{ name: string }>`select current_database() as name`;
	return row?.name ?? "";
});
