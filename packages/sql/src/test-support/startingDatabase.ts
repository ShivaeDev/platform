import { Context, Effect, Fiber, Layer, Redacted, Schedule } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { postgresLayer } from "#postgresLayer.ts";
import { postgresOptions, testDatabase } from "#test/postgres.ts";

interface StartingDatabase {
	readonly peer: Effect.Success<ReturnType<typeof disconnectProxy>>;
	query: Fiber.Fiber<string, SqlError> | undefined;
	readonly sql: SqlClient.SqlClient;
}

function inFlight(engine: StartingDatabase) {
	return engine.query === undefined ? Effect.die(new Error("Start a query first")) : Effect.succeed(engine.query);
}

export const startingDatabase = storyKit({
	clock: "test",
	*create() {
		const peer = yield* disconnectProxy(Redacted.value(postgresOptions.url));
		peer.setReachable(false);
		const context = yield* Layer.build(
			postgresLayer(Redacted.make(peer.url), { connectRetrySchedule: Schedule.spaced("1 second"), maxConnections: 1 }),
		);
		const engine: StartingDatabase = { peer, query: undefined, sql: Context.get(context, SqlClient.SqlClient) };
		return engine;
	},
	name: "PostgreSQL that is still starting",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		answerAfterRetry: () => {
			story.tell("the pool's next connect retry is due");
			return Effect.flatMap(inFlight(engine), (fiber) => passes("1 second", Fiber.join(fiber)));
		},
		becomesReachable: () => {
			story.tell("PostgreSQL starts accepting connections");
			return Effect.sync(() => engine.peer.setReachable(true));
		},
		queryAfterFirstRefusal: () => {
			story.tell("a query starts while PostgreSQL refuses connections, and the pool schedules a connect retry");
			return Effect.gen(function* () {
				engine.query = yield* Effect.forkScoped(
					Effect.map(engine.sql<{ readonly answer: string }>`select 'answered' as answer`, ([row]) => row?.answer ?? "no row"),
					{
						startImmediately: true,
					},
				);
				yield* untilTimer("1 second");
			});
		},
		stillWaiting: () => Effect.map(inFlight(engine), (fiber) => (fiber.pollUnsafe() === undefined ? "waiting" : "settled")),
	}),
});
