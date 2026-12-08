import { expect } from "vitest";
import { highestDraw, lowestDraw, retries } from "#test/retries.ts";

retries.it(
	"a failing call waits the first delay, then twice as long each time, until the waits reach the maximum",
	[],
	function* ({ attempts, failingCallRetries, waitsPass }) {
		const waits = ["1 second", "2 seconds", "4 seconds", "8 seconds", "16 seconds", "30 seconds", "30 seconds"] as const;
		yield* failingCallRetries("1 second", "30 seconds");

		yield* waitsPass(...waits);

		expect(yield* attempts()).toBe(waits.length + 1);
	},
);

retries.it(
	"at its lowest draw every wait is four fifths of its delay, the maximum's too",
	[lowestDraw],
	function* ({ attempts, failingCallRetries, waitsPass }) {
		const waits = ["800 millis", "1600 millis", "3200 millis", "6400 millis", "12800 millis", "24 seconds", "24 seconds"] as const;
		yield* failingCallRetries("1 second", "30 seconds");

		yield* waitsPass(...waits);

		expect(yield* attempts()).toBe(waits.length + 1);
	},
);

retries.it(
	"at its highest draw every wait is six fifths of its delay, the maximum's too",
	[highestDraw],
	function* ({ attempts, failingCallRetries, waitsPass }) {
		const waits = ["1200 millis", "2400 millis", "4800 millis", "9600 millis", "19200 millis", "36 seconds", "36 seconds"] as const;
		yield* failingCallRetries("1 second", "30 seconds");

		yield* waitsPass(...waits);

		expect(yield* attempts()).toBe(waits.length + 1);
	},
);
