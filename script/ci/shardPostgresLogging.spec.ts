import { expect } from "vitest";
import { loggingOff, postgresLogging } from "#ci/test-support/postgresLogging.ts";

postgresLogging.it(
	"enabling CI logging makes new sessions log checkpoints, connections, disconnections and lock waits",
	[loggingOff],
	function* ({ enableLogging, newSessionLogSettings }) {
		expect(yield* newSessionLogSettings()).toBe("log_checkpoints=off log_connections=off log_disconnections=off log_lock_waits=off");

		yield* enableLogging();

		expect(yield* newSessionLogSettings()).toBe("log_checkpoints=on log_connections=on log_disconnections=on log_lock_waits=on");
	},
);
