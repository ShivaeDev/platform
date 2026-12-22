import { NodeHttpClient } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { RemoteStatusError } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";
import { type Lifecycle, makeLifecycle, observeClient } from "#test/http-client/observation.ts";

interface ClientSelection {
	readonly clients: Map<"fetch" | "node", HttpClient.HttpClient>;
	readonly lifecycle: Lifecycle;
	transport: "fetch" | "node";
}

export const createClientEngine = Effect.fnUntraced(function* () {
	const replies: { answer: FakeHttpReply; body: FakeHttpReply } = {
		answer: { status: 200 },
		body: { chunks: ["paper"] },
	};
	const statusFailures: RemoteStatusError[] = [];
	const remote = yield* fakeHttpService({
		routes: {
			answer: { method: "POST", path: "/answer", reply: () => replies.answer },
			body: { path: "/body", reply: () => replies.body },
			order: { path: "/orders/:order", reply: () => replies.body },
			paper: { path: "/paper", reply: () => ({ chunks: ["paper"] }) },
			promotion: { method: "POST", path: "/promotions", reply: () => replies.body },
			search: { method: "POST", path: "/search", reply: () => replies.body },
			token: { method: "POST", path: "/oauth2/token", reply: () => replies.body },
		},
	});
	const lifecycle = yield* makeLifecycle;
	const clients = new Map<"fetch" | "node", HttpClient.HttpClient>();
	const state: ClientSelection = { clients, lifecycle, transport: "fetch" };
	yield* selectClient(state, "fetch");
	function rawClient() {
		const selected = clients.get(state.transport);
		if (selected === undefined) {
			throw new Error(`No ${state.transport} client was built`);
		}
		return selected;
	}
	return { client: () => filterStatus(rawClient()), lifecycle, rawClient, remote, replies, selection: state, statusFailures };
});

export type ClientEngine = Effect.Success<ReturnType<typeof createClientEngine>>;

export const selectClient = Effect.fnUntraced(function* (state: ClientSelection, transport: "fetch" | "node") {
	const context = yield* Layer.build(
		transport === "fetch" ? FetchHttpClient.layer : NodeHttpClient.layerNodeHttpOptions({ keepAlive: true, maxSockets: 1 }),
	);
	const client = yield* HttpClient.HttpClient.pipe(Effect.provide(context));
	const configured =
		transport === "fetch" ? HttpClient.transformResponse(client, Effect.provideService(FetchHttpClient.RequestInit, { redirect: "manual" })) : client;
	state.clients.set(transport, observeClient(configured, transport, state.lifecycle));
	state.transport = transport;
});
