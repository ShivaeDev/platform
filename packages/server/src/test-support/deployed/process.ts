import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Layer } from "effect";
import { Migrator } from "effect/sql";
import { appHost } from "#appDatabase.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { preflight } from "#test/deployed/preflight.ts";

NodeRuntime.runMain(
	Layer.launch(
		appHost({
			group: Ping,
			handlers: pingHandlers,
			migrations: { loader: Migrator.fromRecord({}) },
			policy: "loopback",
			postgresSettings: {},
			preflight,
		}),
	),
);
