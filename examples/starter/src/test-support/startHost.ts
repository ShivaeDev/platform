import { type StartedHostOptions, startedHost } from "@shivaedev/test-kits/host/started.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

export function startHost(options?: StartedHostOptions) {
	return startedHost(app, web, options);
}
