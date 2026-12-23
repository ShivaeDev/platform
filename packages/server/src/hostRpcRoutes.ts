import { ByteSize, Effect, Layer } from "effect";
import { HttpEffect, HttpIncomingMessage, HttpRouter, HttpServerRequest } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { type Rpc, type RpcGroup, RpcSerialization } from "effect/rpc";
import { validateReadPolicies } from "@shivaedev/contract/validateReadPolicies.ts";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import type { schemaSensitiveKeys } from "@shivaedev/errors/schemaSensitiveKeys.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { localRpcGuard } from "@shivaedev/identity/server/adapters/local.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { authenticatedLayer, maybeAuthenticatedLayer } from "@shivaedev/identity/server/session.ts";
import { subjectResolverLayer } from "@shivaedev/identity/server/subjectResolverLayer.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { boundedRpcRequest } from "#boundedRpcRequest.ts";
import { boundedRpcSocket } from "#boundedRpcSocket.ts";
import type { HostSessions } from "#hostOptions.ts";
import { hostRpc, rpcCacheControl } from "#hostRpc.ts";
import type { hostTransport } from "#hostTransport.ts";
import { pageScript } from "#pageScript.ts";
import { redactingRpcSerialization } from "#redactingRpcSerialization.ts";
import type { RequestRequirements } from "#requestServices.ts";
import { rpcRequestTracing } from "#rpcRequestTracing.ts";
import { servedHandlers } from "#servedHandlers.ts";
import { servedModules } from "#servedModules.ts";
import { socketRpc } from "#socketRpc.ts";
import { UnixSocketRequest } from "#UnixSocketRequest.ts";

type BuiltRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never> = ReturnType<
	typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>
>;
type RouteOptions<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never> = {
	readonly assets?: AssetOptions;
	readonly group: RpcGroup.RpcGroup<TRpcs>;
	readonly handlers: Layer.Layer<THandlers, TError, TRequirements>;
	readonly requestServices?: Layer.Layer<TRequestServices, never, TRequestRequirements>;
	readonly rpcPath?: HttpRouter.PathInput;
} & HostSessions<never>;

export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never>(
	options: RouteOptions<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements> & { readonly policy: "loopback" },
	transport: Effect.Success<ReturnType<typeof hostTransport>>,
	sensitive: Effect.Success<ReturnType<typeof schemaSensitiveKeys>>,
): Layer.Layer<
	Layer.Success<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
	Layer.Error<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
	| Exclude<TRequirements, TRequestServices>
	| RequestRequirements<TRpcs, TRequestRequirements>
	| Exclude<Rpc.ServicesServer<TRpcs>, THandlers>
	| Exclude<
			Layer.Services<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
			SessionPolicy | HttpRouter.Request<"Requires", SessionPolicy> | TRequestServices | TRequestRequirements
	  >
>;
export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never>(
	...args: Parameters<typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>
): Layer.Layer<
	Layer.Success<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
	Layer.Error<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
	| Exclude<
			Layer.Services<BuiltRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>,
			TRequestServices | TRequestRequirements
	  >
	| Exclude<TRequirements, TRequestServices>
	| RequestRequirements<TRpcs, TRequestRequirements>
>;
export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never>(
	...args: Parameters<typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>>
) {
	return buildRpcRoutes(...args);
}

function buildRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements, TRequestServices = never, TRequestRequirements = never>(
	options: RouteOptions<TRpcs, THandlers, TError, TRequirements, TRequestServices, TRequestRequirements>,
	{ bodySize, trustedProxy }: Effect.Success<ReturnType<typeof hostTransport>>,
	sensitive: Effect.Success<ReturnType<typeof schemaSensitiveKeys>>,
) {
	const middleware = Layer.merge(
		subjectResolverLayer(),
		options.policy === "loopback"
			? rpcRequestTracing(sensitive)
			: Layer.mergeAll(authenticatedLayer(), maybeAuthenticatedLayer(), rpcRequestTracing(sensitive)),
	);
	const script = options.assets === undefined ? Effect.succeed(undefined) : pageScript(options.assets);
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			yield* validateReadPolicies(options.group);
			yield* servedModules(options.group);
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
			const group = options.group;
			const handler = yield* hostRpc(group, false, options.requestServices).pipe(Effect.provideService(RpcSerialization.RpcSerialization, httpWire));
			const guarded = Effect.flatMap(UnixSocketRequest, (unix) => (unix ? handler : localRpcGuard(handler, trustedProxy)));
			const websocket = yield* hostRpc(group, true, options.requestServices).pipe(Effect.provideService(RpcSerialization.RpcSerialization, wire));
			yield* router.add(
				"OPTIONS",
				options.rpcPath ?? "/rpc",
				ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" }))),
			);
			yield* router.add("GET", options.rpcPath ?? "/rpc", () =>
				boundedRpcSocket(bodySize, options.rpcPath ?? "/rpc").pipe(
					Effect.flatMap((request) =>
						socketRpc(websocket, options, trustedProxy).pipe(
							Effect.provideService(HttpServerRequest.HttpServerRequest, request),
							Effect.provideService(RpcSerialization.RpcSerialization, wire),
						),
					),
				),
			);
			yield* router.add("POST", options.rpcPath ?? "/rpc", () =>
				boundedRpcRequest().pipe(
					Effect.flatMap((request) =>
						guarded.pipe(
							Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)),
							Effect.provideService(HttpServerRequest.HttpServerRequest, request),
							Effect.provideService(RpcSerialization.RpcSerialization, wire),
							HttpEffect.withPreResponseHandler(rpcCacheControl),
						),
					),
				),
			);
		}),
	).pipe(
		Layer.provide(middleware),
		Layer.provide(Layer.unwrap(Effect.map(script, (served) => servedHandlers(options.group, options.handlers, served)))),
		Layer.provide(RpcSerialization.layerNdjson),
	);
}
