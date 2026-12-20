import { Layer } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import type { HostState } from "#test/app-host/state.ts";

export function otlpHost(state: HostState) {
	return appHost({
		...(state.aliasHosts === undefined ? {} : { aliasHosts: state.aliasHosts }),
		...(state.assets === undefined ? {} : { assets: state.assets }),
		...(state.browserErrors === undefined ? {} : { browserErrors: state.browserErrors }),
		...(state.browserTraces === undefined ? {} : { browserTraces: state.browserTraces }),
		config: state.config,
		group: Ping,
		handlers: pingHandlers,
		routes: state.routes,
		rpcPath: state.rpcPath,
		...(state.loopback
			? { policy: "loopback" as const }
			: { sessions: Layer.succeed(SessionPolicy, { ...sessions(state.lookups), nativeOrigins: state.nativeOrigins }) }),
	});
}
