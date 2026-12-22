import { appHost } from "#appHost.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import type { HostState } from "#test/app-host/state.ts";

export function otlpHost({ config, routes }: HostState) {
	return appHost({ config, group: Ping, handlers: pingHandlers, policy: "loopback", routes });
}
