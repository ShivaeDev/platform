import type { Layer } from "effect";
import type { HttpRouter } from "effect/http";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { ModuleLayer } from "#AppModule.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import type { BrowserErrorOptions } from "#browserErrorRoute.ts";

// What only the web server of an application has. Its modules already bring the RPC group, handlers, admin pages and request services.
export interface WebOptions {
	readonly aliasHosts?: readonly string[];
	readonly assets?: AssetOptions;
	readonly browserErrors?: BrowserErrorOptions;
	readonly browserTraces?: boolean;
	readonly maxBodySize?: number;
	readonly policy?: "loopback";
	readonly routes?: Layer.Layer<never, unknown, unknown>;
	readonly rpcPath?: HttpRouter.PathInput;
	readonly services?: ModuleLayer;
	readonly sessions?: Layer.Layer<SessionPolicy>;
}
