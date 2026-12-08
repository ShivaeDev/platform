import { layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { Context, Effect, Layer, Schema } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcMiddleware } from "effect/rpc";
import { collection } from "@shivaedev/changes/keys.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { contract } from "#contract.ts";
import { liveServerLayer } from "#live-server/layer.ts";
import { makeClient } from "#makeClient.ts";
import { query } from "#operation.ts";
import { ResumeSource } from "#resume.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export const records = collection("header-records", Schema.Number);
class Incoming extends RpcMiddleware.Service<Incoming>()("@shivaedev/contract/test/QueryHeaders") {}
const definition = { readPolicy: () => Effect.succeed(true), reads: () => [records.item(1)], success: Schema.String };
const Records = contract("header-records", {
	queries: [query("pushed", { ...definition })],
}).middleware(Incoming);

export const queryHeadersEngine = Effect.fnUntraced(function* (resume?: ResumeSource) {
	const runtime = yield* storyRuntime;
	if (resume !== undefined) {
		runtime.addGlobalLayer(Layer.succeed(ResumeSource, resume));
	}
	const stored = { value: "First" };
	const subscriptions: string[] = [];
	const reads: { readonly reader: string; readonly value: string }[] = [];
	const reactivity = yield* Reactivity.make;
	function read(_payload: unknown, { headers }: { readonly headers: Readonly<Record<string, string>> }) {
		return Effect.sync(() => {
			const reader = headers["x-reader"] ?? "default";
			reads.push({ reader, value: stored.value });
			return `${reader}: ${stored.value}`;
		});
	}
	const services = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group: Records,
			handlers: Layer.merge(
				rpcHandlers(Records.application, { "header-records.pushed": read }),
				Layer.succeed(Incoming, (effect, { headers, rpc }) => {
					if (rpc._tag === "header-records.$changes") {
						subscriptions.push(headers["x-reader"] ?? "default");
					}
					return effect;
				}),
			),
			policy: "loopback",
			services: liveServerLayer.pipe(Layer.provide(Layer.succeed(Reactivity.Reactivity, reactivity))),
		}),
	);
	const server = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP listener");
	}
	const client = makeClient(
		{ records: Records },
		{
			runtime,
			url: `http://127.0.0.1:${server.address.port}/rpc`,
			webSocketConstructor: layerWebSocketConstructor,
		},
	);
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	return { api: client.api.records, reactivity, reads, registry, stored, subscriptions };
});
