import { Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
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
