import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { tableExists } from "#tableExists.ts";

export const readPostgresRelease = Effect.fn("Sql.readPostgresRelease")(function* (table = "effect_sql_migrations") {
	const sql = yield* SqlClient.SqlClient;
	const name = `${table}_release`;
	if (!(yield* tableExists(sql`${sql(name)}`))) {
		return undefined;
	}
	const [row] = yield* sql`select release, recorded_at as "recordedAt" from ${sql(name)}`.withoutTransform.pipe(
		Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ recordedAt: Schema.Date, release: Schema.String })))),
	);
	return row;
});

export const RELEASE_COMPONENT = "database release";

export const recordPostgresRelease = Effect.fnUntraced(function* (release: string, table: string, startedAt: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists ${sql(`${table}_release`)} (
		id boolean primary key default true check (id),
		release text not null,
		recorded_at timestamptz not null
	)`;
	yield* sql`create table if not exists ${sql(`${table}_workers`)} (
		process_id text primary key,
		release text not null,
		heartbeat timestamptz not null
	)`;
	yield* sql`insert into ${sql(`${table}_release`)} (id, release, recorded_at)
		values (true, ${release}, ${startedAt}::timestamptz)
		on conflict (id) do update set release = excluded.release, recorded_at = excluded.recorded_at
		where ${sql(`${table}_release`)}.recorded_at < excluded.recorded_at`;
});

export const pendingPostgresRelease = Effect.fnUntraced(function* (release: string, table: string) {
	const current = yield* readPostgresRelease(table);
	return current?.release === release ? undefined : `Expected release ${release}; recorded ${current?.release ?? "none"}`;
});
