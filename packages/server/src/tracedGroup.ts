import type { Rpc, RpcGroup } from "effect/rpc";
import { rebuildGroup } from "@shivaedev/contract/rebuildGroup.ts";
import { RequestTracing } from "@shivaedev/identity/middleware.ts";

export function tracedGroup<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>): RpcGroup.RpcGroup<R> {
	return rebuildGroup(group, (middlewares) => [...middlewares.filter(({ key }) => key !== RequestTracing.key), RequestTracing]);
}
