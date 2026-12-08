import { Clock, type Context, Deferred, Duration, Effect, Exit, Fiber, Layer, Queue, type Redacted } from "effect";
import { HttpServer } from "effect/http";
import { SqlClient } from "effect/sql";
import { makePgBoss, pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import type { SchemaComponent } from "@shivaedev/sql/SchemaComponent.ts";
import { causeWords } from "@shivaedev/test-story/server/answers.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { appHost } from "#appDatabase.ts";
import type { migrationLoader } from "#test/app-host/migrationLoader.ts";
import { Ping, ping, pingHandlers } from "#test/app-host/ping.ts";

interface MigrationHost {
	readonly hostUrl: Redacted.Redacted;
	readonly lifecycle: string[];
	readonly migrations: { readonly components: SchemaComponent[]; readonly loader: ReturnType<typeof migrationLoader>; readonly table: string };
	readonly table: string;
	readonly url: Redacted.Redacted;
}

export const bootMigrations = Effect.fn("MigrationStory.bootMigrations")(function* (
	state: MigrationHost,
	options: {
		mode?: "check" | "wait";
		pollInterval?: Duration.Input;
		release?: string;
	} = {},
) {
	const recorder = yield* logRecorder;
	const clock = yield* Clock.Clock;
	const sleeps = yield* Queue.unbounded<number>();
	const pollMillis = Duration.toMillis(Duration.fromInputUnsafe(options.pollInterval ?? "10 millis"));
	const services =
		state.migrations.components.length === 0
			? Layer.empty
			: makePgBoss("@test/MigrationJobs")
					.layer({ jobs: [] })
					.pipe(
						Layer.provide(
							pgBossLayer({ connectionString: state.url, migrate: false, schedule: false, schema: `${state.table}_jobs`, supervise: false }),
						),
					);
	const host = appHost({
		application: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`select ready from ${sql(state.table)}`;
			yield* Effect.acquireRelease(
				Effect.sync(() => state.lifecycle.push("started")),
				() => Effect.sync(() => state.lifecycle.push("closed")),
			);
			return {
				config: { port: 0 },
				group: Ping,
				handlers: pingHandlers,
				policy: "loopback" as const,
				services,
			};
		}),
		config: { applicationName: state.table, databaseUrl: state.hostUrl },
		migrations: { ...state.migrations, mode: "wait", pollInterval: "10 millis", ...options },
		postgresSettings: {},
	});
	const ready = yield* Deferred.make<Context.Context<Layer.Success<typeof host>>>();
	const fiber = yield* Effect.gen(function* () {
		yield* Deferred.succeed(ready, yield* Layer.build(host));
		return yield* Effect.never;
	}).pipe(
		Effect.scoped,
		Effect.provide(recorder.layer),
		Effect.provideService(Clock.Clock, {
			...clock,
			sleep: (duration) =>
				Effect.gen(function* () {
					const millis = Duration.toMillis(duration);
					if (millis === pollMillis) {
						yield* Queue.offer(sleeps, millis);
					}
					yield* clock.sleep(duration);
				}),
		}),
		Effect.forkScoped,
	);
	const next = Effect.raceFirst(
		Queue.take(sleeps).pipe(Effect.map((millis) => `sleeps ${millis} ms`)),
		Effect.raceFirst(
			Deferred.await(ready).pipe(Effect.as("ready")),
			Fiber.await(fiber).pipe(Effect.map((exit) => (Exit.isSuccess(exit) ? "ended" : causeWords(exit.cause)))),
		),
	);
	return {
		exit: Fiber.await(fiber),
		fiber,
		migrationLogs: () =>
			recorder.logs
				.map(({ annotations, level, message }): { annotations: typeof annotations; level: string; message: readonly unknown[] } => ({
					annotations,
					level,
					message: Array.isArray(message) ? message : [message],
				}))
				.filter((entry) => entry.message.some((message) => typeof message === "string" && message.toLowerCase().includes("database migrations"))),
		next,
		ping: Effect.gen(function* () {
			const context = yield* Effect.raceFirst(Deferred.await(ready), Fiber.join(fiber));
			const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
			return yield* Effect.tryPromise(() => ping(`${HttpServer.formatAddress(server.address)}/rpc`));
		}),
	};
});

export type BootedHost = Effect.Success<ReturnType<typeof bootMigrations>>;
