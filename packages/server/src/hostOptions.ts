import type { Duration, Layer } from "effect";
import type { RpcGroup } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import type { ModuleLayer } from "#ModuleLayer.ts";

interface HostParts<TServices, TRoutes> {
	readonly aliasHosts?: readonly string[];
	readonly assets?: AssetOptions;
	readonly config?: {
		readonly gracefulShutdownTimeout?: Duration.Input;
		readonly host?: string;
		readonly maxBodySize?: number | undefined;
		readonly port?: number;
		readonly sensitiveKeys?: readonly string[];
	};
	readonly routes?: TRoutes;
	readonly services?: TServices;
}

interface HostCalls<TGroup, THandlers> {
	readonly group: TGroup;
	readonly handlers: THandlers;
}

// The host infers what its sessions Layer provides, so a host given none leaves SessionPolicy unmet for the routes that read it.
export type HostSessions<TSessions extends SessionPolicy = SessionPolicy> =
	| { readonly policy?: undefined; readonly sessions: Layer.Layer<SessionPolicy> & Layer.Layer<TSessions> }
	| { readonly policy: "loopback"; readonly sessions?: never };

export type HostOptions<
	TGroup extends RpcGroup.Any = RpcGroup.Any,
	THandlers extends ModuleLayer = ModuleLayer,
	TServices extends ModuleLayer = ModuleLayer,
	TRoutes extends ModuleLayer = ModuleLayer,
	TSessions extends SessionPolicy = SessionPolicy,
> = HostParts<TServices, TRoutes> &
	(
		| (HostCalls<TGroup, THandlers> & HostSessions<TSessions>)
		| ({ readonly group?: never; readonly handlers?: never } & (HostSessions<TSessions> | { readonly policy?: undefined; readonly sessions?: never }))
	);
