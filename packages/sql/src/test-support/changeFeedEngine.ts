import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Deferred, type Duration, Effect, Exit, Layer, type Queue, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { type ListenerControls, type ListenerEvents, listenerEvents } from "#test/changeFeedListener.ts";
import type { documentsTable, generatedTable, readingsTable, rowsTable } from "#test/changeFeedTables.ts";
import { StoryLogs } from "#test/engines.ts";
import { postgresLayer } from "#test/postgres.ts";

export interface FeedTables {
	documents?: Effect.Success<typeof documentsTable>;
	generated?: Effect.Success<typeof generatedTable>;
	readings?: Effect.Success<typeof readingsTable>;
	rows?: Effect.Success<typeof rowsTable>;
}

export interface FeedTiming {
	readonly heartbeatInterval: Duration.Input;
	readonly heartbeatTimeout: Duration.Input;
	readonly retryDelay: Duration.Input;
}

export interface ChangeFeedEngine {
	readonly announced: string[];
	readonly applied: string[];
	binding: Context.Context<never> | undefined;
	readonly channel: string;
	readonly client: PgClient.PgClient & SqlClient.SqlClient;
	readonly controls: ListenerControls;
	readonly endings: string[];
	readonly events: ListenerEvents;
	readonly feedScope: Scope.Closeable;
	readonly ledger: string;
	liveRows: Queue.Dequeue<number[], SqlError> | undefined;
	readonly logs: readonly RecordedLog[];
	readonly other: SqlClient.SqlClient;
	readonly reactivity: Reactivity.Reactivity;
	readonly stalledCleanup: Effect.Effect<void>;
	readonly tables: FeedTables;
	timing: FeedTiming;
}

function ownedName(prefix: string) {
	return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export const changeFeedEngine = Effect.fnUntraced(function* () {
	const client = yield* PgClient.PgClient;
	const stalledCleanup = yield* Deferred.make<void>();
	const feedScope = yield* Scope.make();
	yield* Effect.addFinalizer(() => Effect.andThen(Deferred.succeed(stalledCleanup, undefined), Scope.close(feedScope, Exit.void)));
	const ledger = ownedName("feed_migrations");
	yield* Effect.addFinalizer(() =>
		Effect.forEach([ledger, `${ledger}_release`, `${ledger}_workers`], (name) => client`drop table if exists ${client(name)}`).pipe(Effect.orDie),
	);
	const engine: ChangeFeedEngine = {
		announced: [],
		applied: [],
		binding: undefined,
		channel: ownedName("feed"),
		client,
		controls: { cleanupStalls: false, history: [], payloads: [] },
		endings: [],
		events: yield* listenerEvents,
		feedScope,
		ledger,
		liveRows: undefined,
		logs: (yield* StoryLogs).logs,
		other: Context.get(yield* Layer.build(Layer.fresh(postgresLayer)), SqlClient.SqlClient),
		reactivity: yield* Reactivity.Reactivity,
		stalledCleanup: Deferred.await(stalledCleanup),
		tables: {},
		timing: { heartbeatInterval: "5 seconds", heartbeatTimeout: "10 seconds", retryDelay: "1 second" },
	};
	return engine;
});
