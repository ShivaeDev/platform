import { expect } from "@effect/vitest";
import { bakery, hasBowls, hasDough, hasOrders, ovenIsLit } from "#test/bakery.ts";
import { mill } from "#test/mill.ts";

bakery.it("marks where an assertion stopped the story", [ovenIsLit(), hasDough(1)], function* ({ oven }) {
	yield* oven.bakesEverything();
	expect(oven.loaves(), "loaves").toBe(2);
});

bakery.it("marks the trait that refused", [ovenIsLit(), hasDough(4), hasBowls(1)]);

bakery.it("prints the story when the bakery breaks", [hasDough(1)], function* ({ oven }) {
	yield* oven.bakesEverything();
});

bakery.it("writes a bakery too large to print to a file", [hasOrders(60)], ({ pantry }) => {
	expect(pantry.orders(), "orders").toHaveLength(0);
});

mill.it("splits the rerun command when a long test name would carry it past the width of a terminal", [], ({ sacks }) => {
	expect(sacks(), "sacks").toBe(1);
});
