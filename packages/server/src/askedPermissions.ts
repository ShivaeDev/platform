import { Option } from "effect";
import { type Rpc, RpcGroup } from "effect/rpc";
import { checkedPermission } from "@shivaedev/identity/permissionMiddleware.ts";

// Every permission that an operation of the group asks for, each once.
export function askedPermissions(group: RpcGroup.Any) {
	const requests: ReadonlyMap<string, Rpc.Any> = RpcGroup.make().merge(group).requests;
	const middlewares = [...requests.values()].flatMap((rpc) => ("middlewares" in rpc && rpc.middlewares instanceof Set ? [...rpc.middlewares] : []));
	return [...new Set(middlewares)].flatMap((middleware) => Option.toArray(checkedPermission(middleware)));
}
