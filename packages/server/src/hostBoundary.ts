import { Context, Effect, Layer, Result, Schema, Stream } from "effect";
import { Rpc, type RpcGroup, type RpcMiddleware, RpcSchema } from "effect/rpc";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { rpcBoundary } from "#rpcBoundary.ts";

const fallback = new InternalServerError({ message: "" });

function rejections(rpc: Rpc.Any) {
	if (!Rpc.isRpc(rpc)) {
		return undefined;
	}
	const middlewares: ReadonlySet<RpcMiddleware.AnyService> = rpc.middlewares;
	const failures: Schema.Top[] = [rpc.errorSchema, ...[...middlewares].map((middleware) => middleware.error)];
	const Rejection = Schema.Union(RpcSchema.isStreamSchema(rpc.successSchema) ? [...failures, rpc.successSchema.error] : failures);
	// The RPC encodes its middleware's errors too, such as a live subscription's Unauthorized. One that cannot carry InternalServerError keeps its own failures.
	return Schema.is(Rejection)(fallback) ? Rejection : undefined;
}

// The RPC server runs each handler it finds under the RPC's key, so replacing that entry bounds every way the handler is reached.
export function hostBoundary<TRpcs extends Rpc.Any, A, E, R>(group: RpcGroup.RpcGroup<TRpcs>, handlers: Layer.Layer<A, E, R>): Layer.Layer<A, E, R> {
	return Layer.effectContext(
		Effect.map(Layer.build(handlers), (context) => {
			const replaced = new Map(context.mapUnsafe);
			for (const rpc of group.requests.values()) {
				const served: Rpc.Handler<string> | undefined = context.mapUnsafe.get(rpc.key);
				const schema = rejections(rpc);
				if (served === undefined || schema === undefined || !Rpc.isRpc(rpc)) {
					continue;
				}
				const boundary = rpcBoundary(schema);
				const streaming = RpcSchema.isStreamSchema(rpc.successSchema);
				replaced.set(rpc.key, {
					...served,
					handler: (...args: Parameters<Rpc.Handler<string>["handler"]>) => {
						const constructed = Result.try(() => served.handler(...args));
						if (Result.isFailure(constructed)) {
							const failure = boundary(Effect.die(constructed.failure));
							return streaming ? Stream.fromEffect(failure) : failure;
						}
						return Rpc.wrapMap(constructed.success, (result) =>
							Effect.isEffect(result) ? boundary(result) : Stream.catchCause(result, (cause) => Stream.fromEffect(boundary(Effect.failCause(cause)))),
						);
					},
				});
			}
			return Context.makeUnsafe<A>(replaced);
		}),
	);
}
