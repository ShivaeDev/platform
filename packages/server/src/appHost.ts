import { Layer } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { Rpc } from "effect/rpc";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHostHttp } from "#appHostHttp.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import type { HostCoreOptions, HostRouteRequirements, HostRoutes, HostSessions } from "#hostOptions.ts";
import type { HostPreflight } from "#hostPreflight.ts";
import { hostPreflight } from "#hostPreflight.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";

export type AppHttpHostOptions<
	TRpcs extends Rpc.Any = never,
	THandlers = never,
	THandlerError = never,
	THandlerRequirements = never,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
> = HostPreflight<TPreflight, TPreflightError, TPreflightRequirements> &
	HostCoreOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TRequestServices,
		TRequestRequirements
	> &
	HostRoutes<TRouteError, TRouteRequirements> &
	HostSessions<TSessions> & { readonly migrations?: undefined };
function buildHttpHost<
	TRpcs extends Rpc.Any = never,
	THandlers = never,
	THandlerError = never,
	THandlerRequirements = never,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
>(
	options: AppHttpHostOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TPreflight,
		TPreflightError,
		TPreflightRequirements,
		TRouteError,
		TRouteRequirements,
		TRequestServices,
		TRequestRequirements,
		TSessions
	>,
) {
	// Without a database the one host is every host, so it confirms what each client sent; fresh, so an app's own live server keeps its own Reactivity.
	const live = Layer.fresh(liveServerLayer).pipe(Layer.provideMerge(Reactivity.layer));
	return appHostHttp(options).pipe(
		Layer.provide(live),
		Layer.provideMerge(hostPreflight(options.preflight, hostSensitiveKeys(options))),
		Layer.provide(hostCrypto),
		Layer.provide(hostModels()),
	);
}

export type HttpHostFactory = <
	TRpcs extends Rpc.Any = never,
	THandlers = never,
	THandlerError = never,
	THandlerRequirements = never,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
>(
	options: AppHttpHostOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TPreflight,
		TPreflightError,
		TPreflightRequirements,
		TRouteError,
		TRouteRequirements,
		TRequestServices,
		TRequestRequirements,
		TSessions
	>,
) => ReturnType<
	typeof buildHttpHost<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		NoInfer<TPreflight>,
		NoInfer<TPreflightError>,
		NoInfer<TPreflightRequirements>,
		TRouteError,
		TRouteRequirements,
		TRequestServices,
		TRequestRequirements,
		TSessions
	>
>;

export const appHost: HttpHostFactory = buildHttpHost;
