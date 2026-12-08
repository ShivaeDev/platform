import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Effect, Exit, Fiber, Layer, Option, Redacted, Scope } from "effect";
import { SqlClient, type SqlConnection } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { disconnectProxy } from "#server/disconnectProxy.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";

export function proxyWithUrlParameters(parameters: readonly ("host" | "port")[]) {
	return storyKit({
		clock: "test",
		*create() {
			const scope = yield* Scope.fork(yield* Scope.Scope);
			const destination = new URL(Redacted.value(adminUrl));
			for (const parameter of parameters) {
				destination.searchParams.set(parameter, parameter === "host" ? destination.hostname : destination.port || "5432");
				if (parameter === "host") {
					destination.hostname = "unused.invalid";
				} else {
					destination.port = "1";
				}
			}
			const peer = yield* disconnectProxy(destination.toString()).pipe(Scope.provide(scope));
			const context = yield* Layer.build(PgClient.layer({ maxConnections: 1, url: Redacted.make(peer.url) }));
			const sql = Context.get(context, SqlClient.SqlClient);
			const connection: {
				current?: SqlConnection.Connection;
				query?: Fiber.Fiber<readonly (readonly unknown[])[] | string, SqlError>;
			} = {};
			return { connection, peer, scope, sql };
		},
		name: "PostgreSQL fault proxy",
		runIf: testDatabase,
		stages: ["connection"],
		verbs: ({ connection, peer, scope, sql }, story) => {
			const query = Effect.suspend(() => connection.current?.executeValues("select 42", []) ?? sql`select 42`.values).pipe(
				Effect.catchTag("SqlError", (error) => (error.reason._tag === "ConnectionError" ? Effect.succeed("connection failed") : Effect.fail(error))),
			);
			function pending() {
				if (connection.query === undefined) {
					throw new Error("No query is in flight");
				}
				return connection.query;
			}
			return {
				close: () => {
					story.tell("the story closes the PostgreSQL proxy");
					return Scope.close(scope, Exit.void);
				},
				disconnect: () => {
					story.tell("the proxy disconnects the PostgreSQL connection");
					return Effect.sync(peer.disconnect);
				},
				query: () => {
					story.tell("the story queries PostgreSQL through the proxy");
					return query;
				},
				queryAnswer: () => {
					story.tell("the story waits for the in-flight query’s answer");
					return Fiber.join(pending());
				},
				queryBeforeDeadline: () => {
					story.tell("200 milliseconds pass while the in-flight query awaits an answer");
					return Effect.gen(function* () {
						const answer = yield* Fiber.await(pending()).pipe(Effect.timeoutOption("200 millis"), Effect.forkScoped);
						yield* untilTimer("200 millis");
						return yield* passes("200 millis", Fiber.join(answer)).pipe(Effect.map((value) => (Option.isNone(value) ? "waiting" : "answered")));
					});
				},
				refuse: () => {
					story.tell("the proxy refuses new PostgreSQL connections");
					return Effect.sync(() => peer.setReachable(false));
				},
				resume: () => {
					story.tell("the proxy resumes PostgreSQL traffic");
					return Effect.sync(() => peer.setResponsive(true));
				},
				stall: () => {
					story.tell("the proxy stalls PostgreSQL traffic");
					return Effect.sync(() => peer.setResponsive(false));
				},
				startQuery: () => {
					story.tell("the story starts a PostgreSQL query through the proxy");
					return Effect.map(Effect.forkScoped(query, { startImmediately: true }), (fiber) => {
						connection.query = fiber;
					});
				},
			};
		},
	});
}

export const proxy = proxyWithUrlParameters([]);

export const connected = proxy.trait("connection", "a PostgreSQL connection is held open through the proxy", function* (engine) {
	engine.connection.current = yield* engine.sql.reserve;
});
