import { Layer } from "effect";
import { type Rpc, RpcGroup } from "effect/rpc";
import { hostBoundary } from "#hostBoundary.ts";
import { hostChanges } from "#hostChanges.ts";
import { hostRpcHandlers } from "#hostRpcs.ts";

export function servedHandlers<R extends Rpc.Any, THandlers, E, TRequirements>(
	group: RpcGroup.RpcGroup<R>,
	handlers: Layer.Layer<THandlers, E, TRequirements>,
	script?: string,
) {
	// Live reruns read the bounded query handlers, and a subscription's own read policy check is bounded by its $changes RPC.
	const changes = RpcGroup.make(...[...group.requests.values()].filter((rpc) => rpc._tag.endsWith(".$changes")));
	return Layer.mergeAll(hostBoundary(changes, hostChanges(group).pipe(Layer.provideMerge(hostBoundary(group, handlers)))), hostRpcHandlers(script));
}
