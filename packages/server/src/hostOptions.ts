import type { Duration, Layer } from "effect";
import type { HttpRouter } from "effect/http";
import type { Rpc, RpcGroup } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import type { BrowserErrorOptions } from "#browserErrorRoute.ts";

export type HostRouteRequirements = HttpRouter.HttpRouter | HttpRouter.Request<"Error", unknown>;

export type HostCoreOptions<
	TRpcs extends Rpc.Any,
	THandlers,
	THandlerError,
	THandlerRequirements,
	TServices,
	TServiceError,
	TServiceRequirements,
	TRequestServices = never,
	TRequestRequirements = never,
> = {
	readonly aliasHosts?: readonly string[];
	readonly assets?: string | AssetOptions;
	readonly browserErrors?: BrowserErrorOptions;
	readonly browserTraces?: boolean;
	readonly config?: {
		readonly buildVersion?: string;
		readonly port?: number;
		readonly socketPath?: string;
		readonly host?: string;
		readonly maxBodySize?: number;
		readonly sensitiveKeys?: readonly string[];
		readonly disablePreemptiveShutdown?: boolean;
		readonly gracefulShutdownTimeout?: Duration.Input;
	};
	readonly requestServices?: Layer.Layer<TRequestServices, never, TRequestRequirements>;
	readonly rpcPath?: HttpRouter.PathInput;
} & (
	| { readonly group: RpcGroup.RpcGroup<TRpcs>; readonly handlers: Layer.Layer<THandlers, THandlerError, THandlerRequirements> }
	| { readonly group?: never; readonly handlers?: never }
) &
	(
		| { readonly services: Layer.Layer<TServices, TServiceError, TServiceRequirements> }
		| ([TServices | TServiceError | TServiceRequirements] extends [never] ? { readonly services?: never } : never)
	);

export interface HostRoutes<TRouteError = never, TRouteRequirements = HostRouteRequirements> {
	readonly routes?: Layer.Layer<never, TRouteError, TRouteRequirements>;
}

export type HostOptions<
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
> = HostCoreOptions<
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
	HostRoutes<TRouteError, TRouteRequirements>;

// The admin area's document guard reads the session of every request under /admin, so only a host with sessions mounts one that guards pages.
export interface HostAdmin<TRequirements = HttpRouter.HttpRouter> {
	readonly admin?: { readonly documents: Layer.Layer<never, never, TRequirements> };
}

// The host infers what its sessions Layer provides, so a host given none leaves SessionPolicy unmet for the routes that read it.
export type HostSessions<TSessions extends SessionPolicy = SessionPolicy> =
	| { readonly policy?: undefined; readonly sessions: Layer.Layer<SessionPolicy> & Layer.Layer<TSessions> }
	| { readonly policy: "loopback"; readonly sessions?: never }
	| { readonly group?: never; readonly policy?: undefined; readonly sessions?: never };

export type HostPolicy<TSessions extends SessionPolicy = SessionPolicy> =
	| (Extract<HostSessions<TSessions>, { readonly sessions: Layer.Any }> & HostAdmin<HttpRouter.HttpRouter | SessionPolicy>)
	| (Exclude<HostSessions<TSessions>, { readonly sessions: Layer.Any }> & HostAdmin);
