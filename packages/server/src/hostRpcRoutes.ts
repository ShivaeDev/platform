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
import { authenticatedUserLayer, authenticatedUserWithProviderAccountsLayer, maybeAuthenticatedLayer } from "@shivaedev/identity/server/session.ts";
import { subjectResolverLayer } from "@shivaedev/identity/server/subjectResolverLayer.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { boundedRpcRequest } from "#boundedRpcRequest.ts";
import { boundedRpcSocket } from "#boundedRpcSocket.ts";
import type { HostSessions } from "#hostOptions.ts";
import { hostRpc, rpcCacheControl } from "#hostRpc.ts";
import type { hostTransport } from "#hostTransport.ts";
import { pageScript } from "#pageScript.ts";
import { permissionChecks } from "#permissionChecks.ts";
import { redactingRpcSerialization } from "#redactingRpcSerialization.ts";
import { rpcRequestTracing } from "#rpcRequestTracing.ts";
import { servedHandlers } from "#servedHandlers.ts";
import { servedModules } from "#servedModules.ts";
import { socketRpc } from "#socketRpc.ts";

type BuiltRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements> = ReturnType<
	typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements>
>;
type RouteOptions<TRpcs extends Rpc.Any, THandlers, TError, TRequirements> = {
	readonly assets?: AssetOptions;
	readonly group: RpcGroup.RpcGroup<TRpcs>;
	readonly handlers: Layer.Layer<THandlers, TError, TRequirements>;
	readonly rpcPath?: HttpRouter.PathInput;
} & HostSessions<never>;

export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements>(
	options: RouteOptions<TRpcs, THandlers, TError, TRequirements> & { readonly policy: "loopback" },
	transport: Effect.Success<ReturnType<typeof hostTransport>>,
	sensitive: Effect.Success<ReturnType<typeof schemaSensitiveKeys>>,
): Layer.Layer<
	Layer.Success<BuiltRoutes<TRpcs, THandlers, TError, TRequirements>>,
	Layer.Error<BuiltRoutes<TRpcs, THandlers, TError, TRequirements>>,
	| TRequirements
	| Exclude<Rpc.ServicesServer<TRpcs>, THandlers>
	| Exclude<Layer.Services<BuiltRoutes<TRpcs, THandlers, TError, TRequirements>>, SessionPolicy | HttpRouter.Request<"Requires", SessionPolicy>>
>;
export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements>(
	...args: Parameters<typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements>>
): BuiltRoutes<TRpcs, THandlers, TError, TRequirements>;
export function hostRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements>(
	...args: Parameters<typeof buildRpcRoutes<TRpcs, THandlers, TError, TRequirements>>
) {
	return buildRpcRoutes(...args);
}

function buildRpcRoutes<TRpcs extends Rpc.Any, THandlers, TError, TRequirements>(
	options: RouteOptions<TRpcs, THandlers, TError, TRequirements>,
	{ bodySize, trustedProxy }: Effect.Success<ReturnType<typeof hostTransport>>,
	sensitive: Effect.Success<ReturnType<typeof schemaSensitiveKeys>>,
) {
	const middleware = Layer.merge(
		subjectResolverLayer(),
		options.policy === "loopback"
			? rpcRequestTracing(sensitive)
			: Layer.mergeAll(
					authenticatedUserLayer(),
					authenticatedUserWithProviderAccountsLayer(),
					maybeAuthenticatedLayer(),
					permissionChecks(options.group),
					rpcRequestTracing(sensitive),
				),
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
			const handler = yield* hostRpc(group, false).pipe(Effect.provideService(RpcSerialization.RpcSerialization, httpWire));
			const guarded = localRpcGuard(handler, trustedProxy);
			const websocket = yield* hostRpc(group, true).pipe(Effect.provideService(RpcSerialization.RpcSerialization, wire));
			yield* router.add(
				"OPTIONS",
				options.rpcPath ?? "/rpc",
				ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" }))),
			);
			yield* router.add("GET", options.rpcPath ?? "/rpc", () =>
				boundedRpcSocket(bodySize, options.rpcPath ?? "/rpc").pipe(
					Effect.flatMap((request) =>
						socketRpc(websocket, options, trustedProxy).pipe(Effect.provideService(HttpServerRequest.HttpServerRequest, request)),
					),
					Effect.provideService(RpcSerialization.RpcSerialization, wire),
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
		Layer.provide(RpcSerialization.layerNdjsonWith({ maxBufferSize: bodySize })),
	);
}
