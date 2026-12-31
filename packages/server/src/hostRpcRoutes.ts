import { ByteSize, Effect, Layer } from "effect";
import { HttpEffect, HttpIncomingMessage, HttpRouter, HttpServerRequest } from "effect/http";
import { RpcGroup, RpcSerialization } from "effect/rpc";
import { validateReadPolicies } from "@shivaedev/contract/validateReadPolicies.ts";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { localRpcGuard } from "@shivaedev/identity/server/adapters/local.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/authenticatedUserLayer.ts";
import { maybeAuthenticatedLayer } from "@shivaedev/identity/server/maybeAuthenticatedLayer.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { subjectResolverLayer } from "@shivaedev/identity/server/subjectResolverLayer.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { boundedRpcRequest } from "#boundedRpcRequest.ts";
import { boundedRpcSocket } from "#boundedRpcSocket.ts";
import { hostRpc, rpcCacheControl } from "#hostRpc.ts";
import type { HostSensitivePolicy } from "#hostSensitiveKeys.ts";
import type { hostTransport } from "#hostTransport.ts";
import type { ModuleLayer } from "#ModuleLayer.ts";
import { pageScript } from "#pageScript.ts";
import { permissionChecks } from "#permissionChecks.ts";
import { redactingRpcSerialization } from "#redactingRpcSerialization.ts";
import { rpcRequestTracing } from "#rpcRequestTracing.ts";
import { servedHandlers } from "#servedHandlers.ts";
import { servedModules } from "#servedModules.ts";
import { socketRpc } from "#socketRpc.ts";

interface RouteOptions<TGroup, THandlers> {
	readonly assets?: AssetOptions;
	readonly group: TGroup;
	readonly handlers: THandlers;
	readonly sessions?: Layer.Layer<SessionPolicy>;
}

export function hostRpcRoutes<TGroup extends RpcGroup.Any, THandlers extends ModuleLayer>(
	options: RouteOptions<TGroup, THandlers>,
	{ bodySize, trustedProxy }: Effect.Success<ReturnType<typeof hostTransport>>,
	sensitive: HostSensitivePolicy,
) {
	const { assets, sessions } = options;
	const group = RpcGroup.make().merge(options.group);
	const signedIn =
		sessions === undefined
			? Layer.empty
			: Layer.mergeAll(authenticatedUserLayer(), maybeAuthenticatedLayer(), permissionChecks(group)).pipe(Layer.provide(sessions));
	const script = assets === undefined ? Effect.succeed(undefined) : pageScript(assets);
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			yield* validateReadPolicies(group);
			yield* servedModules(group);
			const wire = yield* redactingRpcSerialization(sensitive);
			const httpWire: typeof wire = {
				...wire,
				makeUnsafe: () => {
					const parser = wire.makeUnsafe();
					return {
						...parser,
						// Effect's HTTP reader decodes once; its NDJSON parser retains an unterminated frame.
						decode: (data) => parser.decode(typeof data === "string" && !data.endsWith("\n") ? `${data}\n` : data),
					};
				},
			};
			const guarded = localRpcGuard(yield* Effect.provideService(hostRpc(group, false), RpcSerialization.RpcSerialization, httpWire), trustedProxy);
			const websocket = yield* socketRpc(yield* Effect.provideService(hostRpc(group, true), RpcSerialization.RpcSerialization, wire), trustedProxy);
			yield* router.add("OPTIONS", "/rpc", problemResponse(new Forbidden({ message: "Local same-origin requests only" })));
			yield* router.add("GET", "/rpc", () =>
				Effect.flatMap(boundedRpcSocket(bodySize, "/rpc"), (request) =>
					Effect.provideService(websocket, HttpServerRequest.HttpServerRequest, request),
				).pipe(Effect.provideService(RpcSerialization.RpcSerialization, wire)),
			);
			yield* router.add("POST", "/rpc", () =>
				Effect.flatMap(boundedRpcRequest(), (request) =>
					guarded.pipe(
						Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)),
						Effect.provideService(HttpServerRequest.HttpServerRequest, request),
						Effect.provideService(RpcSerialization.RpcSerialization, wire),
						HttpEffect.withPreResponseHandler(rpcCacheControl),
					),
				),
			);
		}),
	).pipe(
		Layer.provide(Layer.mergeAll(subjectResolverLayer(), rpcRequestTracing(sensitive), signedIn)),
		Layer.provide(Layer.unwrap(Effect.map(script, (served) => servedHandlers(group, Layer.mergeAll(options.handlers), served)))),
		Layer.provide(RpcSerialization.layerNdjsonWith({ maxBufferSize: bodySize })),
	);
}
