import { Context, Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup, RpcSchema } from "effect/rpc";
import { rpcBoundaryHandlers } from "@shivaedev/errors/rpcBoundaryHandlers.ts";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";

const options = { unexpected: (message: string) => new InternalServerError({ message }) };
const fallback = new InternalServerError({ message: "" });

type Served = Rpc.Rpc<string, Schema.Top, Schema.Top, Schema.Top>;

// An RPC that cannot carry InternalServerError would fail to encode the boundary's answer, so it keeps its own failures.
function answersInternalError(rpc: Rpc.Any): rpc is Served {
	if (!Rpc.isRpc(rpc)) {
		return false;
	}
	const { errorSchema, successSchema } = rpc;
	return Schema.is(RpcSchema.isStreamSchema(successSchema) ? Schema.Union([errorSchema, successSchema.error]) : errorSchema)(fallback);
}

export function hostBoundary<TRpcs extends Rpc.Any, A, E, R>(group: RpcGroup.RpcGroup<TRpcs>, handlers: Layer.Layer<A, E, R>): Layer.Layer<A, E, R> {
	return Layer.effectContext(
		Effect.gen(function* () {
			const context = yield* Layer.build(handlers);
			const wrapped = yield* Effect.forEach(group.requests.values(), (rpc) => {
				const served: Rpc.Handler<string> | undefined = context.mapUnsafe.get(rpc.key);
				if (served === undefined || !answersInternalError(rpc)) {
					return Effect.succeed(Context.empty());
				}
				const answering: Served = rpc;
				const single: RpcGroup.RpcGroup<Served> = RpcGroup.make(answering);
				// A served handler's result is erased to any RPC's, which the boundary's per-RPC handler types cannot name.
				const handler = served.handler as (...args: Parameters<Rpc.Handler<string>["handler"]>) => Effect.Effect<never>;
				return single.toHandlers(rpcBoundaryHandlers(single, options, { [rpc._tag]: handler })).pipe(Effect.provideContext(served.context));
			});
			return Context.merge(context, Context.makeUnsafe<A>(new Map(wrapped.flatMap((handler) => [...handler.mapUnsafe]))));
		}),
	);
}
