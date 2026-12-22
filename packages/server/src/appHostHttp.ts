import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import type { Rpc } from "effect/rpc";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { aliasRedirect } from "#aliasRedirect.ts";
import { assetHandler } from "#assetHandler.ts";
import { browserErrorRoute } from "#browserErrorRoute.ts";
import { browserTraceRoute } from "#browserTraceRoute.ts";
import { healthRoute } from "#healthRoute.ts";
import { hostApplicationRoutes } from "#hostApplicationRoutes.ts";
import { hostCors } from "#hostCors.ts";
import { hostHttpServices } from "#hostHttpServices.ts";
import type { HostOptions, HostPolicy, HostRouteRequirements } from "#hostOptions.ts";
import { hostRpcRoutes } from "#hostRpcRoutes.ts";
import { hostTransport } from "#hostTransport.ts";
import { nodeHttpServer } from "#nodeHttpServer.ts";
import { type HostSensitivePolicy, redactedHost } from "#redactedHost.ts";

export function appHostHttp<
	TRpcs extends Rpc.Any,
	THandlers,
	THandlerError,
	THandlerRequirements,
	TServices,
	TServiceError,
	TServiceRequirements,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
>(
	options: HostOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TRouteError,
		TRouteRequirements,
		TRequestServices,
		TRequestRequirements
	> &
		HostPolicy<TSessions>,
) {
	return redactedHost(options, (sensitive) => servedHost(options, sensitive));
}

// The host inside its redaction policy; a deferred application runs inside the same policy before it names this host.
export function servedHost<
	TRpcs extends Rpc.Any,
	THandlers,
	THandlerError,
	THandlerRequirements,
	TServices,
	TServiceError,
	TServiceRequirements,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
>(
	options: HostOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TRouteError,
		TRouteRequirements,
		TRequestServices,
		TRequestRequirements
	> &
		HostPolicy<TSessions>,
	sensitive: HostSensitivePolicy,
) {
	const assets = options.assets === undefined ? Layer.empty : assetRoutes(options.assets);
	return Layer.unwrap(
		Effect.gen(function* () {
			const transport = yield* hostTransport(options);
			const { bodySize, client, host, port, trustedProxy } = transport;
			const aliased = options.aliasHosts === undefined ? undefined : yield* aliasRedirect(options.aliasHosts, trustedProxy);
			const application = Layer.mergeAll(options.services ?? Layer.empty);
			const given = options.sessions === undefined ? [] : [options.sessions];
			const rpcGiven: readonly Layer.Layer<SessionPolicy>[] = given;
			const rpcSessions = Layer.mergeAll(Layer.empty, ...rpcGiven);
			const sessions: readonly Layer.Layer<TSessions>[] = given;
			const routes =
				options.group === undefined
					? Layer.empty
					: hostRpcRoutes(options, transport, sensitive).pipe(HttpRouter.provideRequest(rpcSessions), Layer.provide(rpcSessions));
			const server = nodeHttpServer(host, { ...options.config, maxBodySize: bodySize, port });
			const applicationRoutes = hostApplicationRoutes(options.routes, bodySize);
			const browserTraces = options.browserTraces === true ? browserTraceRoute() : Layer.empty;
			const admin = options.admin === undefined ? Layer.empty : options.admin.documents.pipe(Layer.provide(rpcSessions));
			const httpRoutes = Layer.mergeAll(
				routes,
				healthRoute,
				browserErrorRoute(options.browserErrors),
				browserTraces,
				assets,
				applicationRoutes,
				admin,
			).pipe(
				Layer.provide(hostCors(trustedProxy)),
				Layer.provide(HttpRouter.middleware((effect) => Effect.provideService(effect, HostClientAddress, client), { global: true })),
				Layer.provide(Layer.succeed(HostClientAddress, client)),
			);
			return Layer.unwrap(
				HttpRouter.toHttpEffect(httpRoutes).pipe(
					// Building the routes built every repository, so the policy is complete before the server takes a request.
					Effect.tap(() => sensitive.complete),
					Effect.map((handler) =>
						HttpServer.serve(aliased === undefined ? handler : aliased(handler)).pipe(HttpServer.withLogAddress, Layer.provideMerge(server)),
					),
				),
			).pipe(Layer.provideMerge(application), Layer.provide(Layer.mergeAll(Layer.empty, ...sessions)), Layer.provideMerge(hostHttpServices));
		}),
	);
}

function assetRoutes(options: AssetOptions) {
	return HttpRouter.use((router) =>
		Effect.flatMap(assetHandler(options), (handler) =>
			(options.prefix === undefined ? router : router.prefixed(options.prefix)).add("GET", "/*", handler),
		),
	);
}
