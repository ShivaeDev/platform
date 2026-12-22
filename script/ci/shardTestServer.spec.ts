import { expect } from "vitest";
import { preparedServer } from "#ci/test-support/preparedServer.ts";

preparedServer.it(
	"after CI prepares its test server, a new session never waits for the disk and logs checkpoints, connections, disconnections and lock waits",
	[],
	function* ({ newSessionSettings, prepareServer }) {
		yield* prepareServer();

		expect(yield* newSessionSettings()).toBe(
			"fsync=off full_page_writes=off log_checkpoints=on log_connections=on log_disconnections=on log_lock_waits=on synchronous_commit=off",
		);
	},
);
