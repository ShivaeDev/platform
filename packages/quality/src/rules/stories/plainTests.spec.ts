import { expect } from "vitest";
import { storySpecs } from "#rules/stories/specs.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SHOP = {
	"package.json": '{ "name": "@shop/orders", "type": "module", "imports": { "#test/*": "./src/test-support/*" }, "workspaces": ["packages/*"] }',
	"packages/cart/package.json": '{ "name": "@shop/cart" }',
	"packages/cart/src/adding.dom.spec.tsx": `import { describe, expect, it } from "vitest";

describe("a cart", () => {
	it.skip("adds", () => { // reported: as only adding.unit.spec.tsx may. Drive the engine
		expect(1 + 1).toBe(2);
	});
	it("subtracts", () => expect(2 - 1).toBe(1));
});
`,
	"packages/cart/src/rounding.test.ts": `import { test } from "vitest";

test.skip("rounds", () => {}); // reported
`,
	"packages/test-story/package.json": '{ "name": "@shivaedev/test-story" }',
	"packages/test-story/src/telling.spec.ts": `import { it } from "vitest";

it("tells", () => {});
`,
	"src/billing.spec.ts": `import { describe, it as effectIt } from "@effect/vitest";
import { pays } from "#test/orders.ts";

describe("billing", () => {
	effectIt.live("pays", () => pays()); // reported
});
`,
	"src/cancelling.spec.ts": `import { orderLayer } from "#test/orders.ts";
import { layer } from "@effect/vitest";

layer(orderLayer)("cancels", (it) => it.effect("a paid order", () => cancels())); // reported
`,
	"src/labels.spec.ts": `import { readFileSync } from "node:fs";
import { sortBy } from "es-toolkit";
import { expect } from "vitest";
import { orders, scenario } from "#test/orders.ts";

const LETTERS = Array.from("tea", (letter) => letter.toUpperCase());
const TEAS = readFileSync("teas.txt", "utf8").split(",");
const SORTED = sortBy(TEAS, (tea) => tea.length);
const LABEL = "# order".replace("#", () => "Tea");
const paid = orders.trait("served", "alice paid", ({ pay }) => pay());

orders.it("labels an order", [paid], function* ({ label }) {
	expect(yield* label("tea", () => LETTERS)).toBe(LABEL);
});
scenario(\`\${LABEL} is short\`, () => expect(LABEL).toHaveLength(9)); // reported
`,
	"src/Order.materials.test.ts": `import { it } from "vitest";

it("needs tea", () => {}); // reported: as only orderMaterials.unit.spec.ts may
`,
	"src/placing.spec.ts": `import { describe, expect } from "vitest";
import { cards, coupons, kits, orders, restocked, sold } from "#test/orders.ts";

const { it: receipt } = coupons;

describe("placing", () => {
	orders.it("places", [restocked("tea", () => 3)], function* ({ place }) {
		yield* place();
		sold.forEach(({ it }) => it("sold", () => {}));
	});
	describe.each(["tea", "rice"])("of %s", (item) => {
		orders.it.runIf({ configured: true, requirement: "set SHOP_URL" })(\`places \${item}\`, [], ({ place }) => place(item));
	});
});
cards.it("pays by card", [], ({ pay }) => pay());
receipt("takes a coupon", [], ({ pay }) => pay());
for (const kit of kits) {
	kit.it("ships", [], ({ ship }) => ship());
}
for (const [name, kit] of [
	["cash", orders],
	["card", cards],
] as const) {
	kit.it(\`refunds \${name}\`, [], ({ refund }) => refund());
}
for (const kit of [orders, { it: test }]) {
	kit.it("closes", [], () => {}); // reported
}
`,
	"src/prices.ts": "export const total: number = 1;\n",
	"src/prices.typecheck.test.ts": `import { expectTypeOf, test } from "vitest";
import { total } from "./prices.ts";
import { it } from "./test-support/pricedIt.ts";

it("hands the total to the body", ({ total }) => expectTypeOf(total).toBeNumber());
expectTypeOf(total).toEqualTypeOf<number>();
test("is a number", () => { // reported: Write the statements at the top level of the file
	expectTypeOf(total).toBeNumber();
});
`,
	"src/shipping.test.ts": `import { orders, runsLive, ships } from "#test/orders.ts";

runsLive("SHOP_URL")("ships for real", ships); // reported
orders.it("ships", [], ({ ship }) => ship());
`,
	"src/test-support/orders.ts": `import { Layer } from "effect";
import { it } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

function buildKit(paidBy: string) {
	const kit = storyKit({ name: \`orders by \${paidBy}\` });
	return { ...kit, paidBy };
}
export const orders = storyKit({ name: "orders" });
export const cards = buildKit("card");
export const coupons = { it: orders.it };
export const kits = [orders, cards];
export { it as scenario } from "vitest";
export const orderLayer = Layer.empty;
export const runsLive = (variable: string) => it.skipIf(process.env[variable] === undefined);
export function ships() {}
`,
	"src/themes.spec.ts": `import { themeStory } from "@shivaedev/test-kits/theme/adapters/story.ts";

const theme = themeStory(new URL("./main.css", import.meta.url));

theme.it("is readable", [], ({ unreadableColors }) => unreadableColors());
`,
};

ruleStory.it(
	"every test is told through the package's story kit, and a type check stands at the top of its file",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(storySpecs);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
