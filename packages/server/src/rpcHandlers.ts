import type { Effect, Layer, Schema, Scope } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";

type Admitting<TRpc> =
	TRpc extends Rpc.Rpc<infer TTag, infer TPayload, infer TSuccess, infer _TError, infer TMiddleware, infer TRequires>
		? Rpc.Rpc<TTag, TPayload, TSuccess, typeof Schema.Unknown, TMiddleware, TRequires>
		: never;

// The host's boundary answers every failure a handler leaves undeclared, a retryable one with ServiceUnavailable and any other with InternalServerError, so a served handler may fail with anything, as an MCP tool handler may.
export function rpcHandlers<
	TRpcs extends Rpc.Any,
	const THandlers extends RpcGroup.HandlersFrom<Admitting<TRpcs>>,
	TBuildError = never,
	TBuildServices = never,
>(
	group: RpcGroup.RpcGroup<TRpcs>,
	build: THandlers | Effect.Effect<THandlers, TBuildError, TBuildServices>,
): Layer.Layer<Rpc.ToHandler<TRpcs>, TBuildError, Exclude<TBuildServices, Scope.Scope> | RpcGroup.HandlersServices<Admitting<TRpcs>, THandlers>>;
export function rpcHandlers(
	group: RpcGroup.RpcGroup<Rpc.Any>,
	build: RpcGroup.HandlersFrom<Rpc.Any> | Effect.Effect<RpcGroup.HandlersFrom<Rpc.Any>, unknown, unknown>,
) {
	return group.toLayer(build);
}
