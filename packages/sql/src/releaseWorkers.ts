import { Clock, Effect, Option, Random, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { MIGRATIONS_TABLE } from "#migration.ts";
import { readSql } from "#readSql.ts";
import { WorkerReleaseClock } from "#WorkerReleaseClock.ts";

export const releaseWorkers = Effect.fn("Sql.releaseWorkers")(function* (release: string, staleMillis: number, table = MIGRATIONS_TABLE) {
	const sql = yield* SqlClient.SqlClient;
	const processId = `${yield* Random.nextInt}:${yield* Random.nextInt}`;
	const workers = `${table}_workers`;
	const testing = yield* Effect.serviceOption(WorkerReleaseClock);
	const now = Option.isSome(testing)
		? Clock.currentTimeMillis.pipe(
				Effect.provideService(Clock.Clock, testing.value.clock),
				Effect.map((millis) => sql`${new Date(millis).toISOString()}::timestamptz`),
			)
		: Effect.succeed(sql`clock_timestamp()`);
	// PostgreSQL's own time, as text because a Date has no microseconds. A row that is written again keeps it, or an old release would become the newest.
	let beganAt: string | null = null;
	return {
		claim: Effect.gen(function* () {
			const [row] = yield* sql`insert into ${sql(workers)} (process_id, release, heartbeat, began_at)
				values (${processId}, ${release}, ${yield* now}, coalesce(${beganAt}::timestamptz, clock_timestamp()))
				on conflict (process_id) do update set heartbeat = excluded.heartbeat
				returning began_at::text as "beganAt"`.withoutTransform.pipe(
				Effect.flatMap(Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ beganAt: Schema.String })]))),
			);
			beganAt = row.beganAt;
		}),
		heartbeat: now.pipe(
			Effect.flatMap((timestamp) => sql`update ${sql(workers)} set heartbeat = greatest(heartbeat, ${timestamp}) where process_id = ${processId}`),
			Effect.asVoid,
		),
		others: Effect.gen(function* () {
			const rows = yield* readSql(
				Schema.Struct({ newer: Schema.Boolean }),
			)`select coalesce(began_at > ${beganAt}::timestamptz, false) as newer from ${sql(workers)}
				where release <> ${release} and heartbeat > ${yield* now} - ${staleMillis} * interval '1 millisecond'`;
			return { any: rows.length > 0, newer: rows.some(({ newer }) => newer) };
		}),
		remove: sql`delete from ${sql(workers)} where process_id = ${processId}`.pipe(Effect.asVoid),
	};
});
