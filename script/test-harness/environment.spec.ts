import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { fixtureClock } from "#test-harness/test-support/fixtureClock.ts";

fixtureClock.it(
	"uses the fixture Clock in the wrapper, harness and body instead of the default TestClock",
	[],
	function* ({ harnessTime, now, output }) {
		const initialInstant = 1234;

		yield* outcomes([
			["wrapper's clock", () => output(), [initialInstant]],
			["harness's clock", () => harnessTime(), initialInstant],
			["body's clock", () => now(), initialInstant],
		]);
	},
);
