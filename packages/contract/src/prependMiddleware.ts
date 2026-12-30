import { Effect } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import { rebuildGroup } from "#rebuildGroup.ts";

// Native middleware runs in reverse order; identity must supply the viewer before this guard runs.
export function prependMiddleware<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>, key: string): Effect.Effect<RpcGroup.RpcGroup<R>> {
	return Effect.sync(() =>
		rebuildGroup(group, (middlewares) => middlewares.toSorted((left, right) => Number(right.key === key) - Number(left.key === key))),
	);
}
