import { Predicate } from "effect";
import { RpcGroup } from "effect/rpc";

export function joinedGroups(...groups: readonly (RpcGroup.Any | undefined)[]) {
	return RpcGroup.make().merge(...groups.filter(Predicate.isNotUndefined));
}
