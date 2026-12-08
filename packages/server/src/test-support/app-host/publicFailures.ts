import { Effect, Layer } from "effect";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { publicFailureRpc } from "#test/app-host/publicFailureRpc.ts";
import { host } from "#test/app-host/story.ts";

const handlers = rpcHandlers(publicFailureRpc, { publicFailure: (payload) => Effect.fail(payload) });

export const publicFailures = host.trait("configured", "RPC failures contain public application data", (state) => {
	state.build = () => appHost({ config: state.config, group: publicFailureRpc, handlers, policy: "loopback", services: Layer.empty });
});

export function deeplyNested(depth: number): unknown {
	return depth === 0 ? { value: "public leaf" } : { child: deeplyNested(depth - 1) };
}
