import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Deferred, type Duration, Effect, Exit, Layer, Schema, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { makeRepository } from "#repository.ts";
import { type ListenerControls, listenerEvents } from "#test/changeFeedListener.ts";
import { StoryLogs } from "#test/engines.ts";
import { postgresLayer } from "#test/postgres.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

class FeedRow extends Model.Class<FeedRow>("FeedRow")({
	id: Schema.Number,
	list: bucket(Schema.Number),
}) {}

export interface FeedTiming {
	readonly heartbeatInterval: Duration.Input;
	readonly heartbeatTimeout: Duration.Input;
}

export const changeFeedEngine = Effect.fnUntraced(function* () {
	const client = yield* PgClient.PgClient;
	const stalledCleanup = yield* Deferred.make<void>();
	const feedScope = yield* Scope.make();
	yield* Effect.addFinalizer(() => Effect.andThen(Deferred.succeed(stalledCleanup, undefined), Scope.close(feedScope, Exit.void)));
	const ledger = uniqueTable("feed_migrations");
	yield* Effect.addFinalizer(() =>
		Effect.forEach([ledger, `${ledger}_release`, `${ledger}_workers`], (name) => client`drop table if exists ${client(name)}`).pipe(Effect.orDie),
	);
	const tableName = uniqueTable("feed_rows");
	yield* ownTable(client, tableName, client`id integer primary key, list integer not null`);
	const keys = collection(tableName, Schema.Number, { list: Schema.Number });
	const heard: string[] = [];
	const logs: readonly RecordedLog[] = (yield* StoryLogs).logs;
	const controls: ListenerControls = {
		cleanupStalls: false,
		history: [],
		listenTimes: [],
		live: undefined,
		payloads: [],
		refusing: false,
		silent: false,
	};
	const timing: FeedTiming = { heartbeatInterval: "5 seconds", heartbeatTimeout: "10 seconds" };
	const binding: { current: Context.Context<never> } = { current: Context.empty() };
	return {
		binding,
		channel: uniqueTable("feed"),
		client,
		controls,
		events: yield* listenerEvents,
		feedScope,
		heard,
		keys,
		ledger,
		logs,
		other: Context.get(yield* Layer.build(Layer.fresh(postgresLayer)), SqlClient.SqlClient),
		reactivity: yield* Reactivity.Reactivity,
		rows: yield* makeRepository(FeedRow, { collection: keys, spanPrefix: "FeedRows" }),
		stalledCleanup: Deferred.await(stalledCleanup),
		tableName,
		timing: { current: timing },
	};
});

export type ChangeFeedEngine = Effect.Success<ReturnType<typeof changeFeedEngine>>;
