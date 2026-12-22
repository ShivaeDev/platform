import { expect } from "vitest";
import { listenerConnectionStory } from "#test/listenerConnectionStory.ts";

listenerConnectionStory.it(
	"startup fails naming DATABASE_URL when the listener never delivers its heartbeat",
	[],
	function* ({ heartbeatDeadlinePasses, hostStartsWithMutedListener, startupOutcome }) {
		yield* hostStartsWithMutedListener();

		yield* heartbeatDeadlinePasses();

		expect(yield* startupOutcome()).toStrictEqual({
			failure: "listener unavailable",
			message: expect.stringContaining("Set DATABASE_URL to a direct or session-mode connection"),
			setting: "DATABASE_URL",
		});
	},
);
