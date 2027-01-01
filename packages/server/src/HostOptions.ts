import type { Duration, Layer } from "effect";
import type { RpcGroup } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import type { ModuleLayer } from "#ModuleLayer.ts";

export interface HostOptions<
	TGroup extends RpcGroup.Any = RpcGroup.Any,
	THandlers extends ModuleLayer = ModuleLayer,
	TServices extends ModuleLayer = ModuleLayer,
	TRoutes extends ModuleLayer = ModuleLayer,
> {
	readonly aliasHosts?: readonly string[];
	readonly assets?: AssetOptions;
	readonly config?: {
		readonly gracefulShutdownTimeout?: Duration.Input;
		readonly host?: string;
		readonly maxBodySize?: number | undefined;
		readonly port?: number;
		readonly sensitiveKeys?: readonly string[];
	};
	readonly group: TGroup;
	readonly handlers: THandlers;
	readonly routes?: TRoutes;
	readonly services?: TServices;
	readonly sessions: Layer.Layer<SessionPolicy>;
}
