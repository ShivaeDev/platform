import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeFeed, feedListens, listenerCleanupStalls } from "#test/changeFeed.ts";

const TIMED_OUT =
	"failed with PostgreSQL change listener heartbeat timed out without receiving its own notification. Set client to a direct or session-mode connection to the application database.";
const LOST = "Warn: PostgreSQL change listener lost; resynchronizing live streams";
const RECOVERED = "Info: PostgreSQL change listener recovered; resynchronized live streams (downtimeMs 35000, streamCount 0)";

changeFeed.it(
	"an application whose listener cannot work does not start",
	[],
	function* ({ listenerLog, startFeedListeningOn, startFeedWhoseListenStalls }) {
		yield* outcomes([
			["PostgreSQL refuses LISTEN", () => startFeedListeningOn(""), "failed with a SQL syntax error (SQLSTATE 42601)"],
			[
				"log",
				() => listenerLog(),
				[expect.stringMatching(/^Error: PostgreSQL change listener startup failed after .*zero-length delimited identifier/u)],
			],
			["LISTEN never answers", () => startFeedWhoseListenStalls("acquisition"), TIMED_OUT],
			["a pooler swallows the notifications", () => startFeedWhoseListenStalls("heartbeat"), TIMED_OUT],
		]);
	},
);

changeFeed.it(
	"a listener that lost PostgreSQL tries again ever more slowly, and on its return every reader reads again",
	[feedListens()],
	function* ({ heard, listenerLog, listenTimes, loseListener, reconnectsAfter, reconnectWaitsPass, silenceListener }) {
		yield* loseListener();
		yield* reconnectWaitsPass("1 second", "2 seconds", "4 seconds", "8 seconds", "10 seconds");
		yield* reconnectsAfter("10 seconds");

		yield* outcomes([
			["one call to read again per failure, and one for the return", () => heard(), Array.from({ length: 7 }, () => "everything")],
			["log", () => listenerLog(), [LOST, RECOVERED]],
		]);

		yield* silenceListener();
		yield* reconnectWaitsPass("1 second", "2 seconds");

		yield* outcomes([
			["the silent loss is logged like the first", () => listenerLog(), [LOST, RECOVERED, LOST]],
			["LISTEN sent", () => listenTimes(), ["0 s", "1 s", "3 s", "7 s", "15 s", "25 s", "35 s", "51 s", "53 s"]],
		]);
	},
);

changeFeed.it(
	"an application stops although its listener's cleanup never finishes",
	[listenerCleanupStalls(), feedListens({ heartbeatInterval: "1 hour", heartbeatTimeout: "150 millis" })],
	function* ({ closeFeed }) {
		expect(yield* closeFeed()).toBe("closed");
	},
);
