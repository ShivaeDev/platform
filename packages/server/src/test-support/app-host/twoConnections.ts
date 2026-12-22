import * as PgPool from "@effect/sql-pg/PgPool";
import { Context, Effect, Layer, Schema } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const backendOf = Schema.decodeUnknownSync(Schema.Tuple([Schema.Struct({ pid: Schema.Number })]));

export const twoConnections = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const { url: databaseUrl } = yield* PostgresTestDatabase;
		const context = yield* Layer.build(
			appHost({
				config: { host: "127.0.0.1", port: 0 },
				group: Ping,
				handlers: pingHandlers,
				policy: "loopback",
				services: appDatabase({
					config: { databaseUrl, maxConnections: 2 },
					migrations: { loader: Migrator.fromRecord({}) },
					postgresSettings: {},
				}),
			}),
		);
		return context;
	},
	layer: postgres,
	name: "host with two connections",
	runIf: testDatabase,
	stages: [],
	verbs: (context, story) => ({
		nativePoolBackend: () =>
			Effect.gen(function* () {
				const connection = yield* Context.get(context, PgPool.PgPool).reserve;
				const { rows } = yield* connection.query("select pg_backend_pid() as pid");
				return backendOf(rows)[0].pid;
			}).pipe(Effect.scoped),
		slowQueriesAtOnce: (count: number) => {
			story.tell(`${count} slow queries arrive at once`);
			const query = Context.get(context, SqlClient.SqlClient)`select pg_backend_pid() as pid, pg_sleep(0.03)`;
			return Effect.map(Effect.replicateEffect(query, count, { concurrency: "unbounded" }), (answers) => [
				...new Set(answers.map((rows) => backendOf(rows)[0].pid)),
			]);
		},
	}),
});
