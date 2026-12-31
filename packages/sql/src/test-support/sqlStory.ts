import * as PgClient from "@effect/sql-pg/PgClient";
import { Cause, type DateTime, Effect, Fiber, Layer } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { columnKeyTestLayer } from "@shivaedev/test-kits/sql/columnKeyTestLayer.ts";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";
import { toJson } from "@shivaedev/test-story/server/render.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { PostgresOptions } from "#postgresLayer.ts";
import { sqlScript } from "#sqlScript.ts";
import { attempt } from "#test/outcome.ts";
import { testDatabase } from "#test/postgres.ts";
import { Recorded, recorded } from "#test/recorded.ts";

const { url } = testDatabase;

// Each spec file has a database of its own, and each story starts with it empty, so tables can have plain names.
export function onOwnDatabase(client: Partial<PostgresOptions> = {}) {
	const services = Layer.merge(recorded, columnKeyTestLayer);
	const database = makePostgresTestLayer({ maxConnections: 6, ...client, initialize: () => Effect.void, prepare: false, url });
	return {
		around: <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.provide(effect, Layer.fresh(services)),
		clock: "test",
		layer: Layer.merge(database, services),
		runIf: testDatabase,
	} as const;
}

type Services = Layer.Success<ReturnType<typeof onOwnDatabase>["layer"]>;

export interface SqlStory<TRepositories, TVerbs> {
	readonly client?: Partial<PostgresOptions>;
	readonly name: string;
	readonly repositories: Effect.Effect<TRepositories, unknown, Services>;
	readonly tables: string;
	readonly verbs: TVerbs;
}

export function sqlStory<TRepositories extends object, TVerbs extends object>({
	client,
	name,
	repositories,
	tables,
	verbs,
}: SqlStory<TRepositories, TVerbs>) {
	return storyKit({
		...onOwnDatabase(client),
		*create() {
			yield* sqlScript(`drop schema public cascade; create schema public; ${tables}`);
			return { ...(yield* Recorded), repositories: yield* repositories, sql: yield* PgClient.PgClient };
		},
		inspect: ({ announced, logs, statements }) => ({ announced, logs, statements: statements.map((statement) => statement.compile()) }),
		name,
		stages: ["rows"],
		verbs: ({ announced, logs, repositories: built, sql, statements }, { tell }) => ({
			...built,
			...verbs,
			announced: () => Effect.sync(() => announced.splice(0)),
			clockAt: (at: DateTime.DateTime) => TestClock.setTime(at.epochMilliseconds),
			errors: () =>
				Effect.sync(() =>
					logs
						.filter(({ level }) => level === "Error")
						.map(({ annotations, cause, message }) => `${String(message)} ${Cause.pretty(cause).split("\n")[0]} ${toJson(annotations)}`),
				),
			logs: () => Effect.sync(() => logs),
			sql,
			statements: () => Effect.sync(() => statements.splice(0).map((statement) => statement.compile())),
			whileUncommitted: Effect.fnUntraced(function* <A, E, R, E2, R2>(held: Effect.Effect<unknown, E, R>, waiting: Effect.Effect<A, E2, R2>) {
				tell("the first call stays uncommitted until the second waits for it");
				const holder = yield* heldLock(held);
				const waiter = yield* Effect.forkScoped(attempt(waiting));
				yield* waitForBlockedSessions(holder.pid);
				yield* holder.release;
				return yield* Fiber.join(waiter);
			}),
		}),
	});
}
