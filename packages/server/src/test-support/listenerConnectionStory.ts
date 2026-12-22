import { Clock, ConfigProvider, Effect, Fiber, Layer, Redacted } from "effect";
import { Migrator } from "effect/sql";
import { TestClock } from "effect/testing";
import { PostgresListenerError } from "@shivaedev/sql/PostgresListenerError.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { disconnectProxy } from "#test/disconnectProxy.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const engine = Effect.gen(function* () {
	const database = yield* PostgresTestDatabase;
	const proxy = yield* disconnectProxy(Redacted.value(database.url), { dropNotifications: true });
	const start = Effect.gen(function* () {
		const host = appHost({
			config: {
				host: "127.0.0.1",
				port: 0,
			},
			group: Ping,
			handlers: pingHandlers,
			policy: "loopback",
			services: appDatabase({
				config: {
					changes: { channel: "listener_connection_story", heartbeatTimeout: "1 second" },
					clock: yield* Clock.Clock,
				},
				migrations: { loader: Migrator.fromRecord({}) },
				postgresSettings: {},
			}),
		});
		return yield* Layer.build(host.pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": proxy.url } }))))).pipe(
			Effect.as("listening"),
			Effect.catch((error) =>
				error instanceof PostgresListenerError
					? Effect.succeed({ failure: "listener unavailable", message: error.message, setting: error.connectionSetting })
					: Effect.die(error),
			),
			Effect.forkScoped,
		);
	});
	let starting: Effect.Success<typeof start> | undefined;
	return {
		heartbeatDeadlinePasses: () => TestClock.adjust("1 second"),
		hostStartsWithMutedListener: () =>
			Effect.gen(function* () {
				starting = yield* start;
				yield* proxy.dropped;
			}),
		startupOutcome: () => (starting === undefined ? Effect.die("Start the host first") : Fiber.join(starting)),
	};
});

export const listenerConnectionStory = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => engine,
	layer: postgres,
	name: "host listener connection",
	runIf: testDatabase,
	stages: [],
	verbs: (current) => current,
});
