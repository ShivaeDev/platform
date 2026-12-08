import { layerWebSocket, layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { Context, Effect, Fiber, Layer, Predicate, Stream, SubscriptionRef } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Rpc, RpcClient, type RpcGroup, RpcSerialization } from "effect/rpc";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { close, context, start } from "#test/app-host/lifecycle.ts";
import { emptyHost } from "#test/app-host/state.ts";
import { Api, Note, type RerunState, rerunHost } from "#test/rerun/fixture.ts";
import { listen } from "#test/rerun/listen.ts";

type Update = Rpc.SuccessChunk<Rpc.ExtractTag<RpcGroup.Rpcs<typeof Api>, "rerun.$changes">>;
const create = Effect.gen(function* () {
	const state: RerunState & Effect.Success<typeof emptyHost> = {
		...(yield* emptyHost),
		barrier: 0,
		calls: [],
		denied: new Set<string>(),
		notes: new Map([
			[1n, new Note({ id: 1n, owner: "alice", title: "One" })],
			[2n, new Note({ id: 2n, owner: "bob", title: "One of bob's" })],
			[3n, new Note({ id: 3n, owner: "alice", title: "Other" })],
		]),
		policyUnavailable: false,
		queryUnavailable: false,
	};
	state.build = () => rerunHost(state);
	yield* Effect.addFinalizer(() => close(state).pipe(Effect.orDie));
	yield* start(state);
	const protocol = RpcClient.layerProtocolSocket().pipe(
		Layer.provide([
			layerWebSocket(`${state.url.replace(/^http/u, "ws")}/rpc`, { headers: { authorization: "alice" } }),
			RpcSerialization.layerNdjson,
		]),
	);
	const rpc = yield* Effect.flatMap(Layer.build(protocol), (services) =>
		RpcClient.make(Api, { flatten: true }).pipe(Effect.provideContext(services)),
	);
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const client = makeClient(
		{ api: Api },
		{ headers: { authorization: "alice" }, url: `${state.url}/rpc`, webSocketConstructor: layerWebSocketConstructor },
	);
	const mixed = yield* SubscriptionRef.make<readonly Update[]>([]);
	const { updates, finished } = yield* listen(
		rpc("rerun.$changes", {
			queries: [
				{ payload: { title: "One" }, query: "compare" },
				{ payload: undefined, query: "barrier" },
			],
		}),
		(all) => all.some((update) => update._tag === "Result" && update.query === "barrier"),
	);
	return { client, finished, mixed, registry, rpc, state, updates };
});
export const rerunStory = storyKit({
	clock: "test",
	create: () => create,
	inspect: ({ state }) => ({ calls: state.calls, denied: [...state.denied], notes: [...state.notes.values()] }),
	name: "server-pushed queries over WebSocket",
	stages: ["page"],
	verbs: (engine, story) => ({
		arrivals: () =>
			Effect.map(SubscriptionRef.get(engine.updates), (all) =>
				all.flatMap((update) => (update._tag === "Result" && update.query === "barrier" ? [] : [update])),
			),
		batchArrivals: () => SubscriptionRef.get(engine.mixed),
		batchCompleted: () =>
			until(SubscriptionRef.changes(engine.mixed), (all) => all.filter((update) => update._tag === "Unchanged").length >= 2, {
				name: "batched subscription completion",
			}),
		clientReads: () => Effect.sync(() => engine.state.calls.filter((tag) => tag === "rerun.compare" || tag === "rerun.secondary")),
		denyAlice: () => Effect.sync(() => engine.state.denied.add("alice")),
		failQuery: () =>
			Effect.sync(() => {
				engine.state.queryUnavailable = true;
			}),
		failReadPolicy: () =>
			Effect.sync(() => {
				engine.state.policyUnavailable = true;
			}),
		openSecondary: () =>
			Effect.gen(function* () {
				const atom = engine.client.api.api.secondary.query({ title: "One" });
				engine.registry.mount(atom);
				yield* AtomRegistry.getResult(engine.registry, atom);
			}),
		pageEnd: () =>
			AtomRegistry.toStreamResult(engine.registry, engine.client.api.api.compare.query({ title: "One" })).pipe(
				Stream.runDrain,
				Effect.match({
					onFailure: (error) => (Predicate.isTagged(error, "QueryReadDenied") ? "read denied" : String(error)),
					onSuccess: () => "still readable",
				}),
			),
		rename: (id: bigint, title: string) => {
			story.tell(`rename note ${id} to ${title}`);
			return engine.rpc("rerun.rename", { id, title });
		},
		resync: () => Effect.flatMap(context(engine.state), (services) => Context.getUnsafe(services, LiveServer).resync()),
		shown: () => AtomRegistry.getResult(engine.registry, engine.client.api.api.compare.query({ title: "One" })),
		subscriptionDenial: () =>
			until(SubscriptionRef.changes(engine.updates), (all) => all.some((update) => update._tag === "QueryReadDenied"), {
				name: "policy denial",
			}).pipe(Effect.as("read denied")),
		subscriptionEnd: () => answered(Fiber.join(engine.finished)),
		untilChanged: () =>
			until(
				SubscriptionRef.changes(engine.updates),
				(all) => all.filter((update) => update._tag === "Result" && update.query === "barrier").length > 1,
				{ name: "changed query barrier" },
			),
		untilSecondary: (title: string) =>
			until(
				AtomRegistry.toStreamResult(engine.registry, engine.client.api.api.secondary.query({ title: "One" })),
				(rows) => rows.some((note) => note.title === title),
				{ name: `note titled ${title}` },
			),
		untilShown: (title: string) =>
			until(
				AtomRegistry.toStreamResult(engine.registry, engine.client.api.api.compare.query({ title: "One" })),
				(rows) => rows.some((note) => note.title === title),
				{ name: `note titled ${title}` },
			),
	}),
});
export const pageOpen = rerunStory.trait("page", "alice opens her notes filtered to One", (engine) =>
	Effect.gen(function* () {
		const atom = engine.client.api.api.compare.query({ title: "One" });
		engine.registry.mount(atom);
		yield* AtomRegistry.getResult(engine.registry, atom);
	}),
);

export const batchedSubscription = rerunStory.trait("page", "alice subscribes to two queries in the same bucket", (engine) =>
	Effect.gen(function* () {
		const listener = yield* listen(
			engine.rpc("rerun.$changes", {
				queries: [
					{ payload: { title: "One" }, query: "compare" },
					{ payload: { title: "One" }, query: "secondary" },
				],
			}),
			(all) => all.some((update) => update._tag === "Result" && update.query === "secondary"),
		);
		engine.mixed = listener.updates;
	}),
);
