import { expect } from "vitest";
import { pageErrors } from "#test/pageErrors.ts";

pageErrors.it(
	"a page script that throws is reported as the page's uncaught error, and an error it only logs is not",
	[],
	function* ({ uncaughtErrors, visits }) {
		yield* visits("/throws");

		expect(yield* uncaughtErrors()).toStrictEqual(["Uncaught failure"]);
	},
);

pageErrors.it("a page that runs without throwing reports no uncaught errors", [], function* ({ uncaughtErrors, visits }) {
	yield* visits("/");

	expect(yield* uncaughtErrors()).toStrictEqual([]);
});
