import { Effect, Logger, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { host } from "#test/app-host/story.ts";

class OrderRefused extends Schema.TaggedError<OrderRefused>()("OrderRefused", {}) {}

const group = RpcGroup.make(Rpc.make("saveOrder", { error: OrderRefused, payload: { comment: Schema.String }, success: Schema.Void }));
const handlers = rpcHandlers(group, { saveOrder: () => Effect.fail(new OrderRefused()) });

// Effect's tracer logger copies each log's annotations onto the span it runs in, here the RPC's own span.
export const refusesOrders = host.trait(
	"configured",
	"the host refuses every order, whose comment field no policy names, and its logs also become events of their span",
	(state) => {
		state.build = () =>
			appHost({
				config: state.config,
				group,
				handlers,
				policy: "loopback",
				services: Logger.layer([Logger.tracerLogger], { mergeWithExisting: true }),
			});
	},
);
