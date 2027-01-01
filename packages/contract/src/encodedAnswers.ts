import { Context, Option } from "effect";
import { Rpc, RpcGroup, RpcSchema } from "effect/rpc";
import { EncodedUpdate } from "#queryUpdate.ts";
import { ChangesQueries } from "#serverMetadata.ts";

// A live query turns its answer into JSON to compare it with the last one. The host sends that JSON as it is, so its group declares the value
// as already encoded. The browser reads it with the query's own schema, and so does the redaction policy, which takes the group before this.
export function encodedAnswers<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>): RpcGroup.RpcGroup<R>;
export function encodedAnswers(group: RpcGroup.RpcGroup<Rpc.Any>): RpcGroup.RpcGroup<Rpc.Any> {
	const requests = [...group.requests.values()].map((rpc) =>
		Rpc.isRpc(rpc) && RpcSchema.isStreamSchema(rpc.successSchema) && Option.isSome(Context.getOption(rpc.annotations, ChangesQueries))
			? rpc.setSuccess(RpcSchema.Stream(EncodedUpdate, rpc.successSchema.error))
			: rpc,
	);
	return RpcGroup.make(...requests).annotateMerge(group.annotations);
}
