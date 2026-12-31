import { expect } from "vitest";
import { checksSomething } from "#rules/stories/checksSomething.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SHOP = {
	"package.json": '{ "name": "@shop/orders", "type": "module", "imports": { "#*.ts": "./src/*.ts" } }',
	"src/placed.ts": `export function* placesTea(tea) {
	yield* find(tea);
}
`,
	"src/placing.spec.ts": `import { assert, expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { placesTea } from "#placed.ts";
import { showsTea } from "#test-support/checks.ts";
import { orders } from "#test-support/orders.ts";

const answered = (answer) => expect(answer).resolves;

function* paid({ total }) {
	expect(yield* total()).toBe("3");
}

orders.it("places tea and finds it in the list", [], function* ({ list, place }) { // reported: Checks nothing, so it passes whatever the code does
	yield* place("tea");
	yield* list();
});
orders.it("runs", [], function* ({ place }) { // reported
	yield* place("tea");
	expect(true).toBe(true);
	expect(yield* place("rice"));
});
orders.it("reads", [], function* ({ list }) { // reported
	const tea = (yield* list()).find((item) => item === "tea");
	yield* placesTea(tea);
});

orders.it("lists", [], function* ({ list }) {
	expect(yield* list()).toStrictEqual([]);
});
orders.it("tells several things", [], ({ list }) => outcomes([["list", list, []]]));
orders.it("shows tea", [], function* ({ page }) {
	yield* page.untilShows("tea");
});
orders.it("finds tea", [], ({ find }) => find("tea"));
orders.it("shares a check", [], function* (words) {
	yield* paid(words);
});
orders.it("shares an imported check", [], function* ({ list }) {
	showsTea(yield* list());
});
orders.it("answers", [], ({ list }) => answered(list()).toStrictEqual([]));
orders.it("asserts", [], ({ list }) => assert.ok(list));
`,
	"src/rounding.unit.spec.ts": `import { expect, it, test } from "vitest";
import { round } from "#rounding.ts";

it("rounds", () => { // reported
	round(1.5);
});
test.each([1, 2])("rounds %s", (value) => { // reported
	round(value);
});
it("rounds up", () => expect(round(1.5)).toBe("2"));
`,
	"src/test-support/checks.ts": `import { expect } from "vitest";

export function showsTea(list) {
	expect(list).toContain("tea");
}
`,
	"src/test-support/orders.ts": `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const orders = storyKit({ name: "orders", verbs: () => ({ find: () => expect(1).toBe(1) }) });
`,
};

ruleStory.it(
	"a test that states nothing is reported, and one that expects, waits for something to show or calls a shared check is accepted",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(checksSomething);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
