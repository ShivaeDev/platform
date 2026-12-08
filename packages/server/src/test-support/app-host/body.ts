import { Agent } from "node:http";
import { ByteSize, Effect, Layer, Schema } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { boundedRpcRequest } from "#boundedRpcRequest.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { host } from "#test/app-host/story.ts";

const Echo = RpcGroup.make(Rpc.make("echo", { payload: { text: Schema.String }, success: Schema.String }));
export function message(text: string, id = "1") {
	return `${JSON.stringify({ _tag: "Request", headers: [], id, payload: { text }, tag: "echo" })}\n`;
}
export function largestAcceptedMessage(limit: number) {
	const remaining = limit - Buffer.byteLength(message(""));
	const text = "é".repeat(Math.floor(remaining / 2)) + "x".repeat(remaining % 2);
	return { body: message(text), text };
}
export function oversizedBatch(limit: number) {
	return message("small") + message("é".repeat(Math.ceil(limit / 2)), "2");
}
export const echoRpc = host.trait("configured", "RPC records accepted NDJSON bodies", (state) => {
	state.build = () =>
		appHost({
			config: state.config,
			group: Echo,
			handlers: rpcHandlers(Echo, {
				echo: ({ text }) =>
					Effect.sync(() => {
						state.calls.push(text);
						return "accepted";
					}),
			}),
			services: Layer.empty,
			sessions: Layer.succeed(SessionPolicy, sessions(state.lookups)),
		});
});
export const cachedBody = host.trait("configured", "the route reads bounded text and bytes repeatedly", (state) => {
	state.routes = HttpRouter.add("POST", "/body", () =>
		Effect.gen(function* () {
			const bounded = yield* boundedRpcRequest();
			const text = yield* bounded.text;
			const bytes = yield* bounded.arrayBuffer;
			return HttpServerResponse.text(`${text}\n${new TextDecoder().decode(bytes)}\n${yield* bounded.text}`);
		}).pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(128))),
	);
});
export const boundedBody = host.trait("configured", "the body route accepts eight bytes on a persistent connection", (state) => {
	state.routes = HttpRouter.add("POST", "/body", () =>
		Effect.gen(function* () {
			const body = yield* readBoundedBody();
			state.calls.push(Buffer.from(body));
			return HttpServerResponse.uint8Array(new Uint8Array(body));
		}).pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(8))),
	);
	state.agent = new Agent({ keepAlive: true, maxSockets: 1 });
	state.cleanup.push(() => {
		state.agent?.destroy();
	});
});
