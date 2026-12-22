import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { snapshotPrinter } from "#test/snapshotPrinter.ts";

const HEADING = "The bakery when the test failed:";
const LONG_ORDER = "rye".repeat(50);

snapshotPrinter.it("prints native values in words and marks a value that it has already shown", [], function* ({ printedNativeValues }) {
	expect(yield* printedNativeValues()).toStrictEqual({
		counters: { loaves: 0 },
		duplicate: "[shown above]",
		identifier: "9007199254740993n",
		ingredients: { '{"grain":"rye"}': 2 },
		marker: "Symbol(waiting)",
		orders: ["rye", "oat"],
		problem: "RangeError: capacity exceeded",
		self: "[shown above]",
	});
});

snapshotPrinter.it(
	"wraps a long engine between its members, never inside one, and prints an engine it cannot read",
	[],
	function* ({ printed, printedUnreadable }) {
		yield* outcomes([
			["several members", () => printed(["oat", LONG_ORDER, "rye"]), [HEADING, '["oat",', `"${LONG_ORDER}",`, '"rye"]']],
			["one member", () => printed({ order: LONG_ORDER }), [HEADING, `{"order":"${LONG_ORDER}"}`]],
			["a string", () => printed(LONG_ORDER), [HEADING, `"${LONG_ORDER}"`]],
			["nothing", () => printed(undefined), [`${HEADING} undefined`]],
			[
				"an inspect hook that throws",
				() => printedUnreadable(),
				["The bakery when the test failed is unknown: its inspect hook threw inventory is closed"],
			],
		]);
	},
);
