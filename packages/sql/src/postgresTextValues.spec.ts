import { expect } from "vitest";
import { textValues } from "#test/textValues.ts";

textValues.it("a text-protocol read keeps a numeric value exactly as PostgreSQL prints it", [], function* ({ amountAsText }) {
	expect(yield* amountAsText("1.50")).toEqual({ names: ["amount"], values: [["1.50"]] });
});

textValues.it(
	"a text-protocol read inside a transaction sees the transaction's own uncommitted write",
	[],
	function* ({ ordersSeenInsideTransaction }) {
		expect(yield* ordersSeenInsideTransaction()).toEqual([["7"]]);
	},
);
