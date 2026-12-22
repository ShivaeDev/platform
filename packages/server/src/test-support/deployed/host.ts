import { Migrator } from "effect/sql";
import { appHost } from "#appDatabase.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { preflight } from "#test/deployed/preflight.ts";

export const deployedHost = appHost({
	group: Ping,
	handlers: pingHandlers,
	migrations: { loader: Migrator.fromRecord({}) },
	policy: "loopback",
	postgresSettings: {},
	preflight,
});
