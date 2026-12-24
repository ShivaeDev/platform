import { Context, DateTime, Effect, Layer, Option, Queue, Schema } from "effect";
import { type Rpc, type RpcGroup, RpcMiddleware } from "effect/rpc";
import { prependMiddleware } from "@shivaedev/contract/prependMiddleware.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { ChangesQueries } from "@shivaedev/contract/serverMetadata.ts";
import { WaitingUses } from "#WaitingUses.ts";

// The admin area and the account pages belong to Platform. Counting them would say nothing about what people do with the app.
const UNCOUNTED = /^(?:admin|identity)\./u;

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
			if (waiting === undefined || UNCOUNTED.test(rpc._tag)) {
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

// The group keeps its type, because one more middleware in it makes the host's types resolve to unknown.
export function countOperations<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>): Effect.Effect<RpcGroup.RpcGroup<R>>;
export function countOperations(group: RpcGroup.RpcGroup<Rpc.Any>): Effect.Effect<RpcGroup.Any> {
	return prependMiddleware(group.middleware(OperationCounter), OperationCounter.key);
}
