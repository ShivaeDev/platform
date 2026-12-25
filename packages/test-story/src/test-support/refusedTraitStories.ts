import { bakery, hasDough, ovenIsLit } from "#test/bakery.ts";

bakery.it("refuses a mid-story trait at its own line", [ovenIsLit(), hasDough(1)], function* ({ oven, story }) {
	yield* oven.bakesEverything();
	yield* story.apply([hasDough(4)]);
});
