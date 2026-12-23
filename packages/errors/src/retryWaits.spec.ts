import { expect } from "vitest";
import { highestDraw, retries } from "#test/retries.ts";

retries.it(
	"a failing call waits twice as long each time up to the maximum, and at the highest draw each wait is a fifth longer, the maximum's too",
	[highestDraw],
	function* ({ attempts, failingCallRetries, waitsPass }) {
		const waits = ["1200 millis", "2400 millis", "4800 millis", "9600 millis", "19200 millis", "36 seconds", "36 seconds"] as const;
		yield* failingCallRetries("1 second", "30 seconds");

		yield* waitsPass(...waits);

		expect(yield* attempts()).toBe(waits.length + 1);
	},
);
