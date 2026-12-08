import { layerWebSocket, layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { Context, Deferred, Effect, Fiber, Latch, Layer, Option, Stream, SubscriptionRef } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { appHost } from "@shivaedev/server/appHost.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { liveServerLayer } from "#live-server/layer.ts";
import { makeClient } from "#makeClient.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { CurrentViewer } from "#readPolicy.ts";
import { Guard, TimelineData, Unavailable } from "#test/derivedReadsContract.ts";
import { derivedReadsData } from "#test/derivedReadsData.ts";
import { EvolvingTimelines } from "#test/evolvingReadsContract.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export const evolvingReadsEngine = Effect.gen(function* () {
	const runtime = yield* storyRuntime;
	const sql = yield* SqlClient.SqlClient;
	const reactivity = yield* Reactivity.make;
	const registrations = new Map<unknown, number>();
	const tracked = {
		...reactivity,
		registerUnsafe: (...[keys, run]: Parameters<typeof reactivity.registerUnsafe>) => {
			const cancel = reactivity.registerUnsafe(keys, run);
			const names = Array.isArray(keys) ? keys : Object.keys(keys);
			for (const key of names) {
				registrations.set(key, (registrations.get(key) ?? 0) + 1);
			}
			return () => {
				cancel();
				for (const key of names) {
					registrations.set(key, (registrations.get(key) ?? 0) - 1);
				}
			};
		},
	};
	const derived = yield* derivedReadsData.pipe(Effect.provideService(Reactivity.Reactivity, tracked));
	const { create, edit } = derived;
	const timelines = Context.get(yield* Layer.build(derived.data), TimelineData);
	const timelineRead: { armed: boolean; readonly gate: Latch.Latch; reached: Deferred.Deferred<void> | undefined } = {
		armed: false,
		gate: yield* Latch.make(true),
		reached: undefined,
	};
	const data = Layer.succeed(TimelineData, {
		...timelines,
		load: (scope) =>
			timelines.load(scope).pipe(
				Effect.tap(() =>
					Effect.suspend(() => {
						if (!timelineRead.armed || timelineRead.reached === undefined) {
							return Effect.void;
						}
						timelineRead.armed = false;
						return Deferred.succeed(timelineRead.reached, undefined).pipe(Effect.andThen(timelineRead.gate.await));
					}),
				),
			),
	});
	const handlers = rpcHandlers(EvolvingTimelines.application, {
		"evolving.addRecord": ({ body, id, listId }) =>
			sql`insert into records values (${id}, ${listId}, ${body})`.pipe(
				Effect.asVoid,
				Effect.catchTag("SqlError", () => Effect.fail(new Unavailable())),
			),
		"evolving.barrier": () =>
			sql<{ body: string }>`select body from records order by id`.pipe(
				Effect.map((rows) => rows.map(({ body }) => body)),
				Effect.catchTag("SqlError", () => Effect.fail(new Unavailable())),
			),
		"evolving.create": create,
		"evolving.edit": edit,
		"evolving.join": ({ id, scope }) =>
			sql`insert into lists values (${id}, ${scope})`.pipe(
				Effect.asVoid,
				Effect.catchTag("SqlError", () => Effect.fail(new Unavailable())),
			),
		"evolving.leave": ({ id, scope }) =>
			sql`update lists set scope = 'departed' where id = ${id} and scope = ${scope}`.pipe(
				Effect.asVoid,
				Effect.catchTag("SqlError", () => Effect.fail(new Unavailable())),
			),
		"evolving.pushed": ({ scope }) => Effect.flatMap(TimelineData, (current) => current.load(scope)),
		"evolving.timeline": ({ scope }) => Effect.flatMap(TimelineData, (current) => current.load(scope)),
	}).pipe(Layer.provide(data));
	const services = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group: EvolvingTimelines,
			handlers: Layer.merge(
				handlers,
				Layer.succeed(Guard, (effect) => Effect.provideService(effect, CurrentViewer, Option.some({ id: "alice" }))),
			),
			policy: "loopback",
			services: Layer.merge(data, liveServerLayer.pipe(Layer.provideMerge(Layer.succeed(Reactivity.Reactivity, tracked)))),
		}),
	);
	const server = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP listener");
	}
	const url = `http://127.0.0.1:${server.address.port}/rpc`;
	const connection = makeClient({ evolvingTimelines: EvolvingTimelines }, { runtime, url, webSocketConstructor: layerWebSocketConstructor });
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const protocol = RpcClient.layerProtocolSocket().pipe(Layer.provide([layerWebSocket(url.replace(/^http/u, "ws")), RpcSerialization.layerNdjson]));
	const transport = yield* Layer.build(protocol);
	const rpc = yield* RpcClient.make(EvolvingTimelines, { flatten: true }).pipe(Effect.provideContext(transport));
	const updates = yield* SubscriptionRef.make<readonly QueryUpdate[]>([]);
	const finished = yield* rpc("evolving.$changes", {
		queries: [
			{ payload: { scope: "alice" }, query: "timeline" },
			{ payload: { scope: "alice" }, query: "pushed" },
			{ payload: undefined, query: "barrier" },
		],
	}).pipe(
		Stream.runForEach((update) => SubscriptionRef.update(updates, (all) => [...all, update])),
		Effect.forkScoped,
	);
	yield* until(SubscriptionRef.changes(updates), (all) => all.some((update) => update._tag === "Result" && update.query === "barrier"), {
		name: "open timeline subscription",
	}).pipe(Effect.raceFirst(Fiber.join(finished).pipe(Effect.andThen(Effect.die("Subscription ended before opening")))));
	return { api: connection.api.evolvingTimelines, finished, registrations, registry, rpc, sql, timelineRead, updates };
});
