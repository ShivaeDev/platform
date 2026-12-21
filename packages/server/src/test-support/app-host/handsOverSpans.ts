import { Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { host } from "#test/app-host/story.ts";

export const VISITOR_ADDRESS = "203.0.113.7";

const group = RpcGroup.make(Rpc.make("handOver", { payload: { order: Schema.String }, success: Schema.Void }));
const handlers = rpcHandlers(group, {
	handOver: () => Effect.void.pipe(Effect.withSpan("visitor request", { attributes: { "client.address": VISITOR_ADDRESS }, kind: "server" })),
});

// The test client always connects from loopback, so a visitor's own address reaches a server span only through an application's span.
export const handsOverSpans = host.trait(
	"configured",
	`the host answers handOver inside a server span whose client address is ${VISITOR_ADDRESS}`,
	(state) => {
		state.build = () => appHost({ config: state.config, group, handlers, policy: "loopback", services: Layer.empty });
	},
);
