import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changes } from "#test/kit.ts";

changes.it(
	"recording no changes, outside any transaction or in one, tells neither the observer nor the sink",
	[],
	function* ({ observing, inPlace, record, observed, published }) {
		yield* observing(inPlace("outside any transaction", record()));
		yield* observing(inPlace("in a transaction", record()));

		yield* outcomes([
			["observed changes", () => observed(), []],
			["published changes", () => published(), []],
		]);
	},
);
