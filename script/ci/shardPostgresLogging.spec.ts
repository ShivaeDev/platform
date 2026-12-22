import { expect } from "vitest";
import { postgresLogging } from "#ci/test-support/postgresLogging.ts";

postgresLogging.it(
	"after CI enables PostgreSQL logging, a new session logs checkpoints, connections, disconnections and lock waits",
	[],
	function* ({ enableLogging, newSessionLogSettings }) {
		yield* enableLogging();

		expect(yield* newSessionLogSettings()).toBe("log_checkpoints=on log_connections=on log_disconnections=on log_lock_waits=on");
	},
);
