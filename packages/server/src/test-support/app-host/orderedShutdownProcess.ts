import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Clock, Context, Deferred, Effect, Exit, Fiber, Layer, Scope, Stream } from "effect";
import { HttpServer } from "effect/http";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { untilTimer, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { otlpTracing } from "#otlpTracing.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { observeFinalizers } from "#test/app-host/observeFinalizers.ts";
import { HTTP_GRACE_MILLIS, ShutdownApi } from "#test/app-host/ShutdownApi.ts";
import { tellParent } from "#test/app-host/tellParent.ts";

NodeRuntime.runMain(
	Effect.gen(function* () {
		const scope = yield* Scope.make();
		const exported = yield* Deferred.make<void>();
		function exportReceived() {
			Effect.runFork(Deferred.succeed(exported, undefined));
		}
		yield* Effect.acquireRelease(
			Effect.sync(() => process.on("SIGUSR1", exportReceived)),
			() => Effect.sync(() => process.off("SIGUSR1", exportReceived)),
		);
		yield* Effect.addFinalizer(() =>
			Effect.gen(function* () {
				const started = yield* Clock.currentTimeMillis;
				const closing = yield* Scope.close(scope, Exit.void).pipe(Effect.forkChild);
				yield* untilTimer(HTTP_GRACE_MILLIS);
				yield* TestClock.adjust(HTTP_GRACE_MILLIS);
				yield* Deferred.await(exported);
				yield* untilTimer(1000);
				yield* TestClock.adjust(1000);
				yield* Fiber.join(closing);
				yield* tellParent({ _tag: "Stopped", millis: (yield* Clock.currentTimeMillis) - started });
			}).pipe(Effect.orDie),
		);
		const database = appDatabase({ migrations: { loader: Migrator.fromRecord({}) }, postgresSettings: {} });
		const handlers = rpcHandlers(ShutdownApi, {
			watch: () =>
				Stream.unwrap(
					Effect.map(SqlClient.SqlClient, (sql) => {
						const drain = sql`select 1`.pipe(Effect.withSpan("websocket drain"), Effect.orDie);
						const closed = tellParent({ _tag: "Closed", what: "WebSockets" });
						return Stream.make("watching").pipe(Stream.concat(Stream.never), Stream.ensuring(Effect.ensuring(drain, closed)));
					}),
				),
		});
		const host = appHost({
			config: { gracefulShutdownTimeout: HTTP_GRACE_MILLIS, host: "127.0.0.1", port: 0 },
			group: ShutdownApi,
			handlers,
			policy: "loopback",
			services: database,
		});
		const context = yield* Layer.buildWithMemoMap(
			host,
			observeFinalizers(
				new Map<object, string>([
					[database, "database"],
					[otlpTracing, "exporter"],
				]),
			),
			scope,
		);
		const { address } = Context.get(context, HttpServer.HttpServer);
		yield* tellParent({ _tag: "Listening", url: HttpServer.formatAddress(address) });
		yield* Effect.never;
	}).pipe(Effect.scoped, Effect.provide(Layer.effect(Clock.Clock, watchedClock).pipe(Layer.provide(TestClock.layer())))),
);
