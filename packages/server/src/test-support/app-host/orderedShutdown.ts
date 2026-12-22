import * as NodeServices from "@effect/platform-node/NodeServices";
import { layerWebSocket } from "@effect/platform-node/NodeSocket";
import { Deferred, Effect, Layer, Redacted, Stream } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { type OtlpSpan, otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DRAINING_MILLIS, ShutdownApi } from "#test/app-host/ShutdownApi.ts";
import { hostProcess } from "#test/hostProcess.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

interface OrderedShutdownState {
	readonly database: Effect.Success<typeof PostgresTestDatabase>;
	host?: Effect.Success<ReturnType<typeof hostProcess>>;
	receiver?: Effect.Success<ReturnType<typeof otlpReceiver>>;
	spans: () => readonly OtlpSpan[];
}

export const orderedShutdownHost = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<OrderedShutdownState, never, PostgresTestDatabase> {
		return {
			database: yield* PostgresTestDatabase,
			spans: () => [],
		};
	},
	layer: postgres,
	name: "SIGTERM host drain",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (state, story) => {
		function running() {
			if (state.host === undefined) {
				throw new Error("Launch the host before reading it");
			}
			return state.host;
		}
		return {
			exportedDrainSpans: () =>
				Effect.sync(() =>
					state
						.spans()
						.filter((span) => span.name === "websocket drain")
						.map((span) => span.name),
				),
			finalizers: () => Effect.sync(() => running().closed),
			launch: () =>
				Effect.gen(function* () {
					story.tell("the host starts with PostgreSQL and a collector that accepts spans and never answers");
					const receiver = yield* otlpReceiver({ status: () => undefined });
					state.receiver = receiver;
					state.spans = () => receiver.spans;
					state.host = yield* hostProcess(new URL("./orderedShutdownProcess.ts", import.meta.url), {
						"DATABASE_URL": Redacted.value(state.database.url),
						"OTEL_BSP_EXPORT_TIMEOUT": "1000",
						"OTEL_BSP_SCHEDULE_DELAY": "60000",
						"OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url,
					}).pipe(Effect.provide(NodeServices.layer));
				}),
			openWebSocket: () =>
				Effect.gen(function* () {
					story.tell("a real WebSocket RPC stream stays open after its first item");
					const ready = yield* Deferred.make<void, unknown>();
					const protocol = RpcClient.layerProtocolSocket().pipe(
						Layer.provide([layerWebSocket(`${running().url.replace(/^http/u, "ws")}/rpc`), RpcSerialization.layerNdjson]),
					);
					yield* RpcClient.make(ShutdownApi).pipe(
						Effect.flatMap((client) => Stream.runForEach(client.watch(), () => Deferred.succeed(ready, undefined))),
						Effect.provide(protocol),
						Effect.scoped,
						Effect.tapCause((cause) => Deferred.failCause(ready, cause)),
						Effect.forkScoped,
					);
					yield* Deferred.await(ready).pipe(Effect.timeout("5 seconds"));
				}),
			shutdownDuration: () => Effect.suspend(() => running().stopped),
			sigterm: () => {
				story.tell(`SIGTERM interrupts the real host process within its ${DRAINING_MILLIS} ms drain budget`);
				return Effect.gen(function* () {
					yield* running().signal("SIGTERM");
					if (state.receiver === undefined) {
						return yield* Effect.die("Launch the host before shutting it down");
					}
					yield* state.receiver.untilSpan((span) => span.name === "websocket drain", { name: "drain span reaches the collector" });
					yield* running().signal("SIGUSR1");
					yield* running().stopped;
				});
			},
		};
	},
});
