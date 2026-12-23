import { importCycles } from "#rules/imports/cycles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "shop", "type": "module", "imports": { "#*": "./src/*" } }',
	"src/cart.ts": `import type { Order } from "#order.ts";
import type { Discount } from "#discount.ts";
import { LINES } from "#printer.ts";
import { reduced } from "#discount.ts"; // reported: 3 modules import each other at runtime: src/cart.ts, src/discount.ts, src/price.ts. One loop: src/cart.ts -> src/discount.ts -> src/price.ts -> src/cart.ts. Move what they share into a module that imports neither, or import only types with \`import type\`.

export const cartOf = (order: Order): Discount => reduced(order.items.slice(LINES));
export const EMPTY = [];
`,
	"src/checkout.ts": `import { cartOf } from "#cart.ts";
import { printReceipt } from "#receipt.ts";

export const checkout = [cartOf, printReceipt];
`,
	"src/discount.ts": `import { priceOf } from "#price.ts";

export type Discount = number;
export const reduced = (items: readonly string[]) => priceOf(items) / 2;
`,
	"src/item.ts": `import type { Order } from "#order.ts";

export interface Item {
	readonly order: Order;
}
`,
	"src/order.ts": `import type { Item } from "#item.ts";

export interface Order {
	readonly first: Item;
	readonly items: readonly string[];
}
`,
	"src/price.ts": `import { EMPTY } from "#cart.ts";
import { reduced } from "#discount.ts";

export const priceOf = (items: readonly string[]) => (items === EMPTY ? 0 : reduced([]));
`,
	"src/printer.ts": `import { Worker } from "node:worker_threads";

export const LINES = 40;
export const printer = () => new Worker(new URL(import.meta.resolve("#receipt.ts")));
`,
	"src/receipt.ts": `import { LINES } from "#printer.ts";

export const printReceipt = () => LINES;
`,
	"src/routes/account.ts": `import { home } from "#routes/home.ts"; // reported: 2 modules

export const account = home;
`,
	"src/routes/home.ts": `export const home = () => [import("#routes/account.ts"), import("#cart.ts")];
`,
};

ruleStory.it("modules never need each other to start", [repositoryShows(SHOP)], function* ({ check, marked }) {
	yield* check(importCycles);

	yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
});
