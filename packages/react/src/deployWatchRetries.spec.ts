import { expect } from "vitest";
import { lowestDraw, watchRetries } from "#test/deploy-update/watchRetries.ts";

watchRetries.it(
	"a tab that cannot reach the host asks for its version again after half a second, then twice as long each time up to five seconds",
	[],
	function* ({ openTab, subscriptions, waitsPass }) {
		const waits = ["500 millis", "1 second", "2 seconds", "4 seconds", "5 seconds", "5 seconds"] as const;
		yield* openTab();
		yield* waitsPass(...waits);
		expect(yield* subscriptions()).toBe(waits.length + 1);
	},
);

watchRetries.it(
	"at the lowest random draw each version watch retry waits four fifths as long, at the five-second cap too",
	[lowestDraw],
	function* ({ openTab, subscriptions, waitsPass }) {
		const waits = ["400 millis", "800 millis", "1600 millis", "3200 millis", "4 seconds", "4 seconds"] as const;
		yield* openTab();
		yield* waitsPass(...waits);
		expect(yield* subscriptions()).toBe(waits.length + 1);
	},
);
