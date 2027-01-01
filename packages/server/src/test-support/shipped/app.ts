import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { plainApp } from "#test/plainApp.ts";
import { preflight } from "#test/shipped/preflight.ts";

export const app = {
	...plainApp,
	jobs: { runIn: "web" },
	modules: appModules([{ group: Ping, handlers: pingHandlers, name: "ping" }]),
	preflight,
} satisfies AppDescription;
