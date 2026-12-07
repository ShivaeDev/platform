import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import type { Rpc } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { nodeHttpServer } from "#adapters/nodeHttpServer.ts";
import { browserErrorRoute } from "#browserErrorRoute.ts";
import { browserTraceRoute } from "#browserTraceRoute.ts";
import { HostClientAddress } from "#HostClientAddress.ts";
import { healthRoute } from "#healthRoute.ts";
import { hostApplicationRoutes } from "#hostApplicationRoutes.ts";
import { hostAssets } from "#hostAssets.ts";
import { hostCors } from "#hostCors.ts";
import { hostHttpServices } from "#hostHttpServices.ts";
import type { HostOptions, HostPolicy, HostRouteRequirements } from "#hostOptions.ts";
import { hostRpcRoutes } from "#hostRpcRoutes.ts";
import { hostTransport } from "#hostTransport.ts";
import { nativeClientOrigins } from "#nativeClientOrigins.ts";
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
	const assets = options.assets === undefined ? Layer.empty : hostAssets(options.assets);
	return Layer.unwrap(
		Effect.gen(function* () {
			const transport = yield* hostTransport(options);
			const { bodySize, client, host, trustedProxy } = transport;
			const application = Layer.mergeAll(options.services ?? Layer.empty);
			const given = options.sessions === undefined ? [] : [options.sessions];
			const rpcGiven: readonly Layer.Layer<SessionPolicy>[] = given;
			const rpcSessions = Layer.mergeAll(Layer.empty, ...rpcGiven);
			const sessions: readonly Layer.Layer<TSessions>[] = given;
			const routes =
				options.group === undefined
					? Layer.empty
					: hostRpcRoutes(options, transport, sensitive).pipe(HttpRouter.provideRequest(rpcSessions), Layer.provide(rpcSessions));
			const server = nodeHttpServer(host, { ...options.config, maxBodySize: bodySize });
			const applicationRoutes = hostApplicationRoutes(options.routes, bodySize, client);
			const browserTraces = options.browserTraces === true ? browserTraceRoute() : Layer.empty;
			const httpRoutes = Layer.mergeAll(routes, healthRoute, browserErrorRoute(options.browserErrors), browserTraces, assets, applicationRoutes).pipe(
				Layer.provide(options.group === undefined ? Layer.empty : nativeClientOrigins(trustedProxy, "rpc", options.rpcPath)),
				Layer.provide(nativeClientOrigins(trustedProxy, "auth")),
				Layer.provide(hostCors(options.group === undefined ? undefined : (options.rpcPath ?? "/rpc"))),
				Layer.provide(Layer.succeed(HostClientAddress, client)),
			);
			return Layer.unwrap(
				HttpRouter.toHttpEffect(httpRoutes).pipe(
					// Building the routes built every repository, so the policy is complete before the server takes a request.
					Effect.tap(() => sensitive.complete),
					Effect.map((handler) => HttpServer.serve(handler).pipe(HttpServer.withLogAddress, Layer.provideMerge(server))),
				),
			).pipe(Layer.provideMerge(application), Layer.provide(Layer.mergeAll(Layer.empty, ...sessions)), Layer.provideMerge(hostHttpServices));
		}),
	);
}
