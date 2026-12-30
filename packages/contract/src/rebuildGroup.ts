import type { Schema } from "effect";
import { Rpc, RpcGroup, type RpcMiddleware, RpcSchema, type Rpc as RpcType } from "effect/rpc";

type NativeRpc = RpcType.AnyWithProps & { readonly defectSchema: RpcType.DefectSchema };
type Arrange = (middlewares: readonly RpcMiddleware.AnyService[]) => readonly RpcMiddleware.AnyService[];

function hasNativeProps(rpc: RpcType.Any): rpc is NativeRpc {
	return "payloadSchema" in rpc && "successSchema" in rpc && "errorSchema" in rpc && "defectSchema" in rpc && "middlewares" in rpc;
}

function rebuild(rpc: NativeRpc, arrange: Arrange): RpcType.Any {
	const stream = RpcSchema.isStreamSchema(rpc.successSchema) ? rpc.successSchema : undefined;
	let rebuilt: RpcType.Rpc<string, Schema.Top, Schema.Top, Schema.Top, RpcMiddleware.AnyService, unknown> = Rpc.make(rpc._tag, {
		defect: rpc.defectSchema,
		error: stream?.error ?? rpc.errorSchema,
		payload: rpc.payloadSchema,
		...(stream === undefined ? {} : { stream: true as const }),
		success: stream?.success ?? rpc.successSchema,
	});
	rebuilt = rebuilt.annotateMerge(rpc.annotations);
	for (const middleware of arrange([...rpc.middlewares])) {
		rebuilt = rebuilt.middleware(middleware);
	}
	return rebuilt;
}

// An Rpc only ever adds middleware at the end, so another order means building each one anew.
export function rebuildGroup<R extends RpcType.Any>(group: RpcGroup.RpcGroup<R>, arrange: Arrange): RpcGroup.RpcGroup<R>;
export function rebuildGroup(group: RpcGroup.RpcGroup<RpcType.Any>, arrange: Arrange): RpcGroup.RpcGroup<RpcType.Any> {
	const requests = [...group.requests.values()].map((rpc) => (hasNativeProps(rpc) ? rebuild(rpc, arrange) : rpc));
	return RpcGroup.make(...requests).annotateMerge(group.annotations);
}
