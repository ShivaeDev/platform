import type { Rpc } from "effect/rpc";
import type { ReadPolicyGuard } from "#ReadPolicyGuard.ts";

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
