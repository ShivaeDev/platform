import { randomUUID } from "node:crypto";
import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, Exit, Layer, Redacted, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { answered, countWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type ObserveOptions, observeUntil } from "#server/observeUntil.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";
import { withCatalogClock } from "#test/withCatalogClock.ts";

type AfterFirstRead = "alice's session closes" | "bob connects";

export const observation = storyKit({
	around: withCatalogClock,
	clock: "test",
	create: () =>
		Effect.gen(function* () {
			const marker = `observe_${randomUUID().replaceAll("-", "")}`;
			const url = new URL(Redacted.value(adminUrl));
			url.searchParams.set("application_name", marker);
			const alice = yield* Effect.acquireRelease(Scope.make(), (scope) => Scope.close(scope, Exit.void));
			const seen: number[] = [];
			return { alice, connect: PgClient.makeClient({ url: Redacted.make(url.toString()) }), marker, seen };
		}),
	inspect: ({ seen }) => ({ seen }),
	layer: PgClient.layer({ url: adminUrl }).pipe(Layer.provideMerge(Reactivity.layer)),
	name: "catalog observation",
	runIf: testDatabase,
	stages: ["sessions"],
	verbs: (engine, story) => {
		const openSessions = Effect.flatMap(SqlClient.SqlClient, (sql) =>
			Effect.map(sql`select 1 from pg_stat_activity where application_name = ${engine.marker}`, (rows) => rows.length),
		);
		const changes: Record<AfterFirstRead, Effect.Effect<unknown, unknown, Reactivity.Reactivity | Scope.Scope>> = {
			"alice's session closes": Scope.close(engine.alice, Exit.void),
			"bob connects": engine.connect,
		};
		return {
			sessionsSeen: () => {
				story.tell("the story reads how the number of open sessions changed during the wait");
				return Effect.sync(() =>
					engine.seen.filter((count, index) => index === 0 || count !== engine.seen[index - 1]).map((count) => countWords(count, "session")),
				);
			},
			waitForNoSessions: ({ afterFirstRead, ...options }: ObserveOptions & { readonly afterFirstRead?: AfterFirstRead } = {}) => {
				story.tell(`the story waits until no session is open${afterFirstRead === undefined ? "" : `, and ${afterFirstRead} after the first read`}`);
				const read = Effect.tap(openSessions, (count) => {
					engine.seen.push(count);
					return afterFirstRead !== undefined && engine.seen.length === 1 ? changes[afterFirstRead] : Effect.void;
				});
				return answered(
					Effect.map(
						observeUntil(read, (count) => count === 0, "every session to close", options),
						(count) => `settled on ${countWords(count, "session")}`,
					),
					(error) => (error instanceof Error ? error.message : String(error)),
				);
			},
		};
	},
});

export const aliceConnected = observation.trait("sessions", "alice has an open session", ({ alice, connect }) =>
	Effect.provideService(connect, Scope.Scope, alice),
);
