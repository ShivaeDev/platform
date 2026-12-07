import { Context, Effect, Option } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import type { ReadPolicyGuard } from "#ReadPolicyGuard.ts";
import { QueryDefinition } from "#serverMetadata.ts";

type QueryContract<R> =
	R extends Rpc.Rpc<infer TTag, infer _Payload, infer _Success, infer _Error, infer TMiddleware, infer _Requires>
		? TTag extends `${string}.$changes`
			? never
			: typeof ReadPolicyGuard extends TMiddleware
				? TTag extends `${infer TName}.${string}`
					? TName
					: never
				: never
		: never;

type StreamedContract<TTag> = TTag extends `${infer TName}.$changes` ? TName : never;

type Unstreamed<R extends Rpc.Any> = Exclude<QueryContract<R>, StreamedContract<R["_tag"]>>;

// A bound query receives its results over its contract's `$changes` stream, so a group served without that stream leaves the query waiting.
export type LiveGroup<R extends Rpc.Any> = [Unstreamed<R>] extends [never]
	? unknown
	: `Serve the whole contract, not its application group: contract ${Unstreamed<R>} has queries but no $changes stream`;

function contractOf(tag: string) {
	return tag.slice(0, tag.lastIndexOf("."));
}

export const validateLiveGroup = Effect.fnUntraced(function* <R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>) {
	const unstreamed = new Set<string>();
	for (const rpc of group.requests.values()) {
		const name = contractOf(rpc._tag);
		if (Option.isSome(Context.getOption(rpc.annotations, QueryDefinition)) && !group.requests.has(`${name}.$changes`)) {
			unstreamed.add(name);
		}
	}
	if (unstreamed.size > 0) {
		const names = [...unstreamed].sort((left, right) => left.localeCompare(right)).join(", ");
		return yield* Effect.die(
			new Error(
				`Contracts ${names} are served without their $changes streams, so their bound queries never receive a result. Serve each contract itself, not contract.application.`,
			),
		);
	}
});
