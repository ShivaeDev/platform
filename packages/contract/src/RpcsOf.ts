import type { Rpc } from "effect/rpc";

// RpcGroup.Rpcs compares a contract with every method of RpcGroup, up to 30,000 of the compiler's steps for each operation, and a statement
// may take five million. The map of requests has the same answer.
export type RpcsOf<TGroup> = TGroup extends { readonly requests: ReadonlyMap<string, infer TRpc extends Rpc.Any> }
	? string extends TRpc["_tag"]
		? never
		: TRpc
	: never;
