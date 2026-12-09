import { expect } from "vitest";
import { changeFeed, feedListens } from "#test/changeFeed.ts";

changeFeed.it(
	"a lost listener asks PostgreSQL to listen again after one second, then twice as long each time up to ten seconds",
	[feedListens()],
	function* ({ listenTimes, loseListener, reconnectWaitsPass }) {
		yield* loseListener();
		yield* reconnectWaitsPass("1 second", "2 seconds", "4 seconds", "8 seconds", "10 seconds", "10 seconds");
		expect(yield* listenTimes()).toStrictEqual(["0 s", "1 s", "3 s", "7 s", "15 s", "25 s", "35 s"]);
	},
);

changeFeed.it(
	"a listener that reconnected and confirmed its heartbeat waits one second again after its next loss",
	[feedListens()],
	function* ({ listenTimes, loseListener, reconnectWaitsPass, reconnectsAfter }) {
		yield* loseListener();
		yield* reconnectWaitsPass("1 second", "2 seconds");
		yield* reconnectsAfter("4 seconds");
		yield* loseListener();
		yield* reconnectWaitsPass("1 second", "2 seconds");
		expect(yield* listenTimes()).toStrictEqual(["0 s", "1 s", "3 s", "7 s", "8 s", "10 s"]);
	},
);
