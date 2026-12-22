import { expect } from "vitest";
import { pageErrors } from "#test/pageErrors.ts";

pageErrors.it(
	"a page's uncaught errors are what its scripts threw, not what they logged and nothing on a page that works",
	[],
	function* ({ uncaughtErrors, visits }) {
		yield* visits("/");
		expect(yield* uncaughtErrors()).toStrictEqual([]);

		yield* visits("/throws");
		expect(yield* uncaughtErrors()).toStrictEqual(["Uncaught failure"]);
	},
);
