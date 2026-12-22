import { Cause, Context, Effect, Layer, Result, Schema, Stream } from "effect";
import { Rpc, type RpcGroup, type RpcMiddleware, RpcSchema } from "effect/rpc";
import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";
import { recordOriginalOnSpan } from "#recordOriginalOnSpan.ts";

function rejections(rpc: Rpc.AnyWithProps) {
	const middlewares: ReadonlySet<RpcMiddleware.AnyService> = rpc.middlewares;
	const failures: Schema.Top[] = [rpc.errorSchema, ...[...middlewares].map((middleware) => middleware.error)];
	const Rejection = Schema.Union(RpcSchema.isStreamSchema(rpc.successSchema) ? [...failures, rpc.successSchema.error] : failures);
	// The RPC encodes its middleware's errors too, such as a live subscription's Unauthorized; an RPC that cannot encode InternalServerError fails to encode the answer, and the original never leaves.
	return Rejection;
}

function answering(rpc: Rpc.AnyWithProps) {
	const boundary = rpcBoundary(rejections(rpc));
	return <TA, TE, TR>(effect: Effect.Effect<TA, TE, TR>) => boundary(effect).pipe(Effect.tapCause(recordOriginalOnSpan));
}

function bounded(handler: Rpc.Handler<string>["handler"], rpc: Rpc.AnyWithProps) {
	const answer = answering(rpc);
	const streaming = RpcSchema.isStreamSchema(rpc.successSchema);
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

// Handlers answer for themselves, so a defect that arrives here is a middleware's. The RPC server would end every call of the connection with it.
export function middlewareBoundary<A, E, R>(call: Effect.Effect<A, E, R>, rpc: Rpc.AnyWithProps): Effect.Effect<A, E, R>;
export function middlewareBoundary<A, R>(call: Effect.Effect<A, unknown, R>, rpc: Rpc.AnyWithProps): Effect.Effect<A, unknown, R> {
	return Effect.catchCauseIf(call, Cause.hasDies, (cause) => answering(rpc)(Effect.failCause(cause)));
}

// The RPC server runs each handler it finds under the RPC's key, so replacing that entry bounds every way the handler is reached.
export function hostBoundary<TRpcs extends Rpc.Any, A, E, R>(group: RpcGroup.RpcGroup<TRpcs>, handlers: Layer.Layer<A, E, R>): Layer.Layer<A, E, R> {
	return Layer.effectContext(
		Effect.map(Layer.build(handlers), (context) => {
			const replaced = new Map(context.mapUnsafe);
			for (const rpc of group.requests.values()) {
				const served: Rpc.Handler<string> | undefined = context.mapUnsafe.get(rpc.key);
				if (served !== undefined && Rpc.isRpc(rpc)) {
					replaced.set(rpc.key, { ...served, handler: bounded(served.handler, rpc) });
				}
			}
			return Context.makeUnsafe<A>(replaced);
		}),
	);
}
