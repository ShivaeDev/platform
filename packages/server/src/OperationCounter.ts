import { Context, DateTime, Effect, Layer, Option, Queue, Schema } from "effect";
import { type Rpc, RpcMiddleware } from "effect/rpc";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { ChangesQueries } from "@shivaedev/contract/serverMetadata.ts";
import { isCounted } from "#isCounted.ts";
import { WaitingUses } from "#WaitingUses.ts";

const Opened = Schema.decodeUnknownOption(Schema.Struct({ queries: Schema.Array(Schema.Struct({ query: Schema.String })) }));

function operationsOf(rpc: Rpc.AnyWithProps, payload: unknown): readonly string[] {
	if (Option.isNone(Context.getOption(rpc.annotations, ChangesQueries))) {
		return [rpc._tag];
	}
	const contract = rpc._tag.slice(0, -"$changes".length);
	return Option.match(Opened(payload), { onNone: () => [], onSome: ({ queries }) => queries.map(({ query }) => `${contract}${query}`) });
}

export class OperationCounter extends RpcMiddleware.Service<OperationCounter>()("@shivaedev/server/OperationCounter") {
	static readonly layer = Layer.effect(
		this,
		Effect.map(WaitingUses, (waiting) => (effect, { payload, rpc }) => {
			if (waiting === undefined || !isCounted(rpc._tag)) {
				return effect;
			}
			return Effect.gen(function* () {
				const viewer = yield* CurrentViewer;
				if (Option.isSome(viewer)) {
					const at = yield* DateTime.now;
					yield* Queue.offerAll(
						waiting,
						operationsOf(rpc, payload).map((name) => ({ amount: 1, at, kind: "operation" as const, name, personId: viewer.value.id })),
					);
				}
				return yield* effect;
			});
		}),
	);
}
