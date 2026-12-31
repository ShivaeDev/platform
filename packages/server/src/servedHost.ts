import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import type { Rpc, RpcGroup } from "effect/rpc";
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
import type { HostOptions } from "#hostOptions.ts";
import { hostRpcRoutes } from "#hostRpcRoutes.ts";
import type { HostSensitivePolicy } from "#hostSensitiveKeys.ts";
import { hostTransport } from "#hostTransport.ts";
import type { ModuleLayer } from "#ModuleLayer.ts";
import { nodeHttpServer } from "#nodeHttpServer.ts";
import { securityHeaders } from "#securityHeaders.ts";

export function servedHost<
	TRpcs extends Rpc.Any,
	THandlers extends ModuleLayer,
	TServices extends ModuleLayer,
	TRoutes extends ModuleLayer,
	TSessions extends SessionPolicy,
>(options: HostOptions<RpcGroup.RpcGroup<TRpcs>, THandlers, TServices, TRoutes, TSessions>, sensitive: HostSensitivePolicy) {
	const { group, handlers } = options;
	const assets = options.assets === undefined ? Layer.empty : assetRoutes(options.assets);
	return Layer.unwrap(
		Effect.gen(function* () {
			const transport = yield* hostTransport(options);
			const { bodySize, client, host, port, trustedProxy } = transport;
			const aliased = options.aliasHosts === undefined ? undefined : yield* aliasRedirect(options.aliasHosts, trustedProxy);
			const application = Layer.mergeAll(options.services ?? Layer.empty);
			const sessions = options.sessions === undefined ? [] : [options.sessions];
			if (group !== undefined) {
				yield* sensitive.serve(group);
			}
			const calls =
				group === undefined || handlers === undefined ? Layer.empty : hostRpcRoutes({ ...options, group, handlers }, transport, sensitive);
			const server = nodeHttpServer(host, { ...options.config, maxBodySize: bodySize, port });
			const applicationRoutes = hostApplicationRoutes(Layer.mergeAll(options.routes ?? Layer.empty), bodySize, options.assets);
			const httpRoutes = Layer.mergeAll(calls, healthRoute, browserErrorRoute(options.assets), browserTraceRoute, assets, applicationRoutes).pipe(
				Layer.provide(hostCors(trustedProxy)),
				Layer.provide(HttpRouter.middleware((effect) => Effect.provideService(effect, HostClientAddress, client), { global: true })),
				Layer.provide(Layer.succeed(HostClientAddress, client)),
			);
			return Layer.unwrap(
				HttpRouter.toHttpEffect(httpRoutes).pipe(
					// Building the routes built every repository, so the policy is complete before the server takes a request.
					Effect.tap(() => sensitive.complete),
					Effect.map((handler) =>
						HttpServer.serve(securityHeaders(aliased === undefined ? handler : aliased(handler))).pipe(
							HttpServer.withLogAddress,
							Layer.provideMerge(server),
						),
					),
				),
			).pipe(Layer.provideMerge(application), Layer.provide(Layer.mergeAll(Layer.empty, ...sessions)), Layer.provideMerge(hostHttpServices));
		}),
	);
}

function assetRoutes(options: AssetOptions) {
	return HttpRouter.use((router) => Effect.flatMap(assetHandler(options), (handler) => router.add("GET", "/*", handler)));
}
