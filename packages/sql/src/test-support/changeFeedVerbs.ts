import { Cause, Deferred, Effect, Exit, Option, Schema } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { changes } from "#changes.ts";
import { migratePostgres } from "#migrations.ts";
import type { Body, Step } from "#test/body.ts";
import type { ChangeFeedEngine } from "#test/changeFeedEngine.ts";
import { endingOf, failureOf, outcomeOf } from "#test/outcome.ts";
import { startFeed } from "#test/startFeed.ts";
import { Rejected, Unavailable } from "#test/transactionEngine.ts";
import { withChangeCoverage } from "#test/withChangeCoverage.ts";
import { type InvalidationKeys, invalidateOnCommit, transact } from "#transact.ts";

type Publication = "local" | "shared";

const decodePayload = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(Schema.Unknown)));

function onSqlError(error: SqlError) {
	const reason = error.reason._tag === "UnknownError" && error.reason.message !== "" ? error.reason.message : failureOf(error);
	return new Unavailable({ message: `storage unavailable after ${reason}` });
}

function ending(exit: Exit.Exit<unknown, unknown>) {
	return Exit.isSuccess(exit) ? "committed" : outcomeOf(exit);
}

export function changeFeedVerbs(engine: ChangeFeedEngine, tell: (line: string) => void) {
	const { client, keys, other, payloads, rows, tableName } = engine;
	function inFeed<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.suspend(() => Effect.provideContext(effect, engine.binding.current));
	}
	function transactOn<A, E, R>(sql: SqlClient.SqlClient, effect: Effect.Effect<A, E, R>) {
		return Effect.map(Effect.exit(inFeed(transact(effect, { onSqlError })).pipe(Effect.provideService(SqlClient.SqlClient, sql))), ending);
	}
	function wordOf(key: unknown) {
		return typeof key === "string"
			? key
					.replace(`["bucket","${tableName}","list",`, "list ")
					.replace(/^(?<list>list \d+)\]$/u, "$<list>")
					.replace(`${tableName}:`, "row ")
					.replace(tableName, "the table")
			: JSON.stringify(key);
	}
	// PostgreSQL delivers in commit order, so a key sent now arrives after everything the story sent before it.
	const delivered = Effect.gen(function* () {
		const sentinel = `sentinel:${crypto.randomUUID()}`;
		const seen = yield* Deferred.make<void>();
		const stop = engine.reactivity.registerUnsafe([sentinel], () => Deferred.doneUnsafe(seen, Exit.void));
		yield* other`select pg_notify(${engine.channel}, ${JSON.stringify([sentinel])})`;
		yield* Deferred.await(seen);
		stop();
	});
	function insertRaw(id: number) {
		return client`insert into ${client(tableName)} (id, list) values (${id}, ${id * 10})`;
	}
	function declared(id: number) {
		return changes({ [tableName]: [keys.item(id)], lists: [keys.bucket.list(id * 10)] });
	}
	return {
		announce: (announced: InvalidationKeys) =>
			Effect.suspend(() => {
				tell(`${JSON.stringify(announced).slice(0, 60)} is announced`);
				return inFeed(invalidateOnCommit(announced));
			}),
		anotherHostSends: (payload: string) =>
			Effect.suspend(() => {
				tell(`another host sends ${payload}`);
				return Effect.asVoid(other`select pg_notify(${engine.channel}, ${payload})`);
			}),
		checkCoverage: (id: number, ...recorded: readonly Publication[]) =>
			Effect.suspend(() => {
				tell(`the coverage check runs a raw writer that saves row ${id} and records it ${recorded.length === 0 ? "nowhere" : recorded.join()}`);
				const written = Effect.andThen(
					insertRaw(id),
					Effect.forEach(recorded, (publication) => declared(id).record({ publication }), { discard: true }),
				);
				return endingOf(inFeed(withChangeCoverage(written, declared(id)))).pipe(Effect.map((found) => found.split(":")[0]));
			}),
		errorsLogged: () => Effect.sync(() => engine.logs.filter(({ level }) => level === "Error").map(({ cause }) => Cause.pretty(cause))),
		heard: () => Effect.map(delivered, () => engine.heard.splice(0)),
		// A local key wakes its readers inside the process and a shared one through PostgreSQL, so either can come first.
		heardInAnyOrder: () => Effect.map(delivered, () => engine.heard.splice(0).sort()),
		inOtherTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the other client begins a transaction");
				return transactOn(other, Effect.gen(body));
			}),
		inTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the main client begins a transaction");
				return transactOn(client, Effect.gen(body));
			}),
		migrate: (name: string, body: () => Generator<Effect.Effect<unknown, unknown, SqlClient.SqlClient>, void, never>) =>
			Effect.suspend(() => {
				tell(`the migrator runs ${name}`);
				const loader = Migrator.fromRecord({ [name]: Effect.gen(body) });
				return endingOf(inFeed(migratePostgres({ loader, lockTimeout: "5 seconds", table: engine.ledger })));
			}),
		publishCommand: (announced: readonly unknown[], sync?: SyncToken) =>
			Effect.gen(function* () {
				tell(`a command publishes ${JSON.stringify(announced)}${sync === undefined ? "" : ` with sync token ${sync.id} of ${sync.client}`}`);
				const { publish } = yield* CommandPublication;
				return yield* Effect.match(publish(announced, sync), {
					onFailure: ({ cause }) => `publication failed: ${Cause.pretty(cause).split("\n")[0]}`,
					onSuccess: () => "published",
				});
			}).pipe(inFeed),
		rejects: () =>
			Effect.suspend(() => {
				tell("the body rejects its work");
				return Effect.fail(new Rejected({ message: "rejected" }));
			}),
		repositorySaves: (id: number) =>
			Effect.suspend(() => {
				tell(`the repository saves row ${id} in list ${id * 10}`);
				return inFeed(rows.insertVoid({ id, list: id * 10 }));
			}),
		sent: () =>
			Effect.map(delivered, () =>
				payloads
					.splice(0)
					.map((payload) => Option.getOrElse(decodePayload(payload), () => [payload]).map(wordOf))
					.filter((words) => !words.some((word) => word.startsWith("sentinel:"))),
			),
		startFeedListeningOn: (channel: string) =>
			Effect.suspend(() => {
				tell(`the change feed starts listening on ${JSON.stringify(channel)}`);
				return endingOf(startFeed(engine, channel));
			}),
		storedRows: () =>
			Effect.map(client<{ readonly id: number }>`select id from ${client(tableName)} order by id`, (found) => found.map(({ id }) => id)),
		writerSaves: (id: number, ...recorded: readonly Publication[]) =>
			Effect.suspend(() => {
				tell(`a raw writer saves row ${id} in list ${id * 10} and records it as ${recorded.join(" and ")}`);
				return Effect.andThen(
					insertRaw(id),
					Effect.forEach(recorded, (publication) => inFeed(declared(id).record({ publication })), { discard: true }),
				);
			}),
	};
}
