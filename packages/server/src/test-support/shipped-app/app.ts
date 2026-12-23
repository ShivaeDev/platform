import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { preflight } from "#test/shipped-app/preflight.ts";

export const app = {
	database: {},
	modules: appModules([{ group: Ping, handlers: pingHandlers, name: "ping" }]),
	preflight,
} satisfies AppDescription;
