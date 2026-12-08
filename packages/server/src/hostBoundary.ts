import { Context, Effect, Layer, Result, Schema, Stream } from "effect";
import { Rpc, type RpcGroup, type RpcMiddleware, RpcSchema } from "effect/rpc";
import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";
import { recordOriginalOnSpan } from "#recordOriginalOnSpan.ts";

function rejections(rpc: Rpc.Any) {
	if (!Rpc.isRpc(rpc)) {
		return undefined;
	}
	const middlewares: ReadonlySet<RpcMiddleware.AnyService> = rpc.middlewares;
	const failures: Schema.Top[] = [rpc.errorSchema, ...[...middlewares].map((middleware) => middleware.error)];
	const Rejection = Schema.Union(RpcSchema.isStreamSchema(rpc.successSchema) ? [...failures, rpc.successSchema.error] : failures);
	// The RPC encodes its middleware's errors too, such as a live subscription's Unauthorized; an RPC that cannot encode InternalServerError fails to encode the answer, and the original never leaves.
	return Rejection;
}

function bounded(handler: Rpc.Handler<string>["handler"], schema: Schema.Top, streaming: boolean) {
	const boundary = rpcBoundary(schema);
	function answer<TA, TE, TR>(effect: Effect.Effect<TA, TE, TR>) {
		return boundary(effect).pipe(Effect.tapCause(recordOriginalOnSpan));
	}
	return (...args: Parameters<Rpc.Handler<string>["handler"]>) => {
		const constructed = Result.try(() => handler(...args));
		if (Result.isFailure(constructed)) {
			const failure = answer(Effect.die(constructed.failure));
			return streaming ? Stream.fromEffect(failure) : failure;
		}
		return Rpc.wrapMap(constructed.success, (result) =>
			Effect.isEffect(result) ? answer(result) : Stream.catchCause(result, (cause) => Stream.fromEffect(answer(Effect.failCause(cause)))),
		);
	};
}

// The RPC server runs each handler it finds under the RPC's key, so replacing that entry bounds every way the handler is reached.
export function hostBoundary<TRpcs extends Rpc.Any, A, E, R>(group: RpcGroup.RpcGroup<TRpcs>, handlers: Layer.Layer<A, E, R>): Layer.Layer<A, E, R> {
	return Layer.effectContext(
		Effect.map(Layer.build(handlers), (context) => {
			const replaced = new Map(context.mapUnsafe);
			for (const rpc of group.requests.values()) {
				const served: Rpc.Handler<string> | undefined = context.mapUnsafe.get(rpc.key);
				const schema = rejections(rpc);
				if (served !== undefined && schema !== undefined && Rpc.isRpc(rpc)) {
					replaced.set(rpc.key, { ...served, handler: bounded(served.handler, schema, RpcSchema.isStreamSchema(rpc.successSchema)) });
				}
			}
			return Context.makeUnsafe<A>(replaced);
		}),
	);
}
