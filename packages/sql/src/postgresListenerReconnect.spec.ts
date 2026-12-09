import { expect } from "vitest";
import { changeFeed, feedListens } from "#test/changeFeed.ts";

changeFeed.it(
	"a lost listener asks PostgreSQL to listen again after one second, then twice as long each time up to ten seconds",
	[feedListens()],
	function* ({ listens, loseListener, reconnectWaitsPass }) {
		const waits = ["1 second", "2 seconds", "4 seconds", "8 seconds", "10 seconds", "10 seconds"] as const;
		yield* loseListener();
		yield* reconnectWaitsPass(...waits);
		expect(yield* listens()).toBe(waits.length + 1);
	},
);
