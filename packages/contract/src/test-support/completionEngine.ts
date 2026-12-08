import { layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { Context, Deferred, Effect, Layer, Schema } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { collection } from "@shivaedev/changes/keys.ts";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { clientActivity } from "#clientActivity.ts";
import { contract } from "#contract.ts";
import { liveServerLayer } from "#live-server/layer.ts";
import { makeClient } from "#makeClient.ts";
import { query } from "#operation.ts";
import { ResumeSource } from "#resume.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export class ReadFailed extends Schema.TaggedError<ReadFailed>()("ReadFailed", {}) {}
export const records = collection("completion-records", Schema.Number);

export const completionEngine = Effect.gen(function* () {
	const runtime = yield* storyRuntime;
	const state = { allowed: true, broken: false, failed: false, held: false, unavailable: false, value: "First" };
	const resumes = new Set<() => void>();
	const received = yield* Deferred.make<void>();
	const answer = yield* Deferred.make<void>();
	const definition = {
		readPolicy: () => Effect.sync(() => state.allowed),
		reads: () => [records.item(1)],
		rejections: { ReadFailed, ServiceUnavailable },
		success: Schema.String,
	};
	const Records = contract("completion-records", {
		queries: [query("pushed", { ...definition })],
	});
	const reactivity = yield* Reactivity.make;
	const read = Effect.gen(function* () {
		yield* Deferred.succeed(received, undefined);
		if (state.held) {
			yield* Deferred.await(answer);
		}
		if (state.broken) {
			return yield* Effect.die(new Error("The records disk at /srv/records is full"));
		}
		if (state.unavailable) {
			return yield* Effect.fail(new ServiceUnavailable({ message: "Records are resting." }));
		}
		return yield* state.failed ? Effect.fail(new ReadFailed()) : Effect.succeed(state.value);
	});
	const { group, handlers } = yield* appModules(
		[{ group: Records, handlers: Records.application.toLayer({ "completion-records.pushed": () => read }), name: "records" }],
		{ wording: { message: "Records broke." } },
	).pipe(Effect.orDie);
	const services = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group,
			handlers,
			policy: "loopback",
			services: liveServerLayer.pipe(Layer.provide(Layer.succeed(Reactivity.Reactivity, reactivity))),
		}),
	);
	const server = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP listener");
	}
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	runtime.addGlobalLayer(
		Layer.succeed(ResumeSource, (resume) => {
			resumes.add(resume);
			return () => resumes.delete(resume);
		}),
	);
	const connection = makeClient(
		{ records: Records },
		{
			runtime,
			url: `http://127.0.0.1:${server.address.port}/rpc`,
			webSocketConstructor: layerWebSocketConstructor,
		},
	);
	function run<A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof connection.Client> | Reactivity.Reactivity>) {
		return AtomRegistry.getResult(registry, connection.runtime.atom(effect));
	}
	return {
		activity: clientActivity(connection),
		answer,
		api: connection.api.records,
		reactivity,
		received,
		registry,
		resumes,
		run,
		state,
		view: connection.api.records.pushed.query(),
	};
});
