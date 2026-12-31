import { Clock, Context, Effect, Layer, Queue, Schema, Stream } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { collection } from "@shivaedev/changes/keys.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appDatabase } from "#appDatabase.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

interface State {
	context?: Context.Context<SqlClient.SqlClient | Context.Service.Identifier<typeof LiveServer>>;
	hints?: Queue.Dequeue<string>;
}

const notes = collection("notes", Schema.Number);
const APPLICATION_NAME = "pool_lifetime";

function services(state: State) {
	if (state.context === undefined) {
		throw new Error("Start the database first");
	}
	return state.context;
}

export const poolLifetime = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (state: State) {
			const database = yield* PostgresTestDatabase;
			const clock = yield* Clock.Clock;
			state.context = yield* Layer.build(
				appDatabase({
					config: {
						applicationName: APPLICATION_NAME,
						clock,
						databaseUrl: database.url,
						maxConnections: 2,
					},
					migrations: {
						loader: Migrator.fromRecord({ "001_notes": SqlClient.SqlClient.use((sql) => sql`create table notes (id integer primary key)`) }),
					},
					postgresSettings: {},
				}),
			);
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	create: () => Effect.sync((): State => ({})),
	layer: postgres,
	name: "application connection recycling",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (state, story) => {
		function listeners() {
			return SqlClient.SqlClient.use(
				(sql) =>
					sql<{
						readonly pid: number;
						readonly query: string;
					}>`select pid, query from pg_stat_activity where datname = current_database() and application_name = ${APPLICATION_NAME}`,
			);
		}
		return {
			lifetimePasses: () => {
				story.tell("twice the ten minutes pass that a connection may live");
				return TestClock.adjust("20 minutes");
			},
			listenerBackend: () => Effect.map(listeners(), (rows) => rows.find((row) => row.query.startsWith("LISTEN "))?.pid),
			nextHint: () => (state.hints === undefined ? Effect.die("Subscribe first") : Queue.take(state.hints)),
			noteIsWritten: (id: number) =>
				SqlClient.SqlClient.use((sql) => sql`insert into notes values (${id})`).pipe(
					Effect.andThen(invalidateOnCommit([notes.item(id)])),
					transact(),
					Effect.provideContext(services(state)),
				),
			subscribe: () =>
				Effect.gen(function* () {
					const hints = Context.get(services(state), LiveServer);
					const heard = yield* Queue.unbounded<string>();
					yield* Stream.unwrap(hints.register([notes.item(1), notes.item(2)])).pipe(
						Stream.flatMap(({ stream }) => stream),
						Stream.runForEach(({ reason }) => Queue.offer(heard, reason)),
						Effect.forkScoped,
					);
					yield* Queue.take(heard);
					state.hints = heard;
				}),
		};
	},
});
