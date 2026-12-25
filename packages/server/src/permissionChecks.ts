import { Layer, Option } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import { checkedPermission, type PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";
import { permissionLayer } from "@shivaedev/identity/server/permissionLayer.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

type PermissionChecks<TRpcs extends Rpc.Any> = Layer.Layer<Extract<Rpc.Middleware<TRpcs>, PermissionCheck>, never, SessionPolicy>;

// The server half of every permission that an operation of the group names.
export function permissionChecks<TRpcs extends Rpc.Any>(group: RpcGroup.RpcGroup<TRpcs>): PermissionChecks<TRpcs>;
export function permissionChecks(group: RpcGroup.RpcGroup<Rpc.Any>): Layer.Layer<never, never, SessionPolicy> {
	const middlewares = [...group.requests.values()].flatMap((rpc) =>
		"middlewares" in rpc && rpc.middlewares instanceof Set ? [...rpc.middlewares] : [],
	);
	const checks = [...new Set(middlewares)].flatMap((middleware) => Option.toArray(Option.map(checkedPermission(middleware), permissionLayer)));
	return Layer.mergeAll(Layer.empty, ...checks);
}
