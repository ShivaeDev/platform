import { storyEngine } from "#rules/stories/engine.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"node_modules/ulid/index.d.ts": "export function createId(): string;\n",
	"node_modules/ulid/package.json": '{ "name": "ulid", "types": "./index.d.ts" }',
	"package.json": '{ "name": "@shop/orders", "type": "module", "imports": { "#test/*": "./src/test-support/*" }, "workspaces": ["packages/*"] }',
	"packages/test/package.json": '{ "name": "@shivaedev/test" }',
	"packages/test/src/running.spec.ts": `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

storyKit({}).it("starts and stops", [], () => {});
`,
	"src/labels.unit.test.ts": `import { orders } from "#test/orders.ts";

orders.it("labels", [], () => {});
`,
	"src/Orders.spec.ts": `import { makeOrders } from "./Orders.ts";
import { orders } from "#test/orders.ts";

orders.it("starts empty", [], () => assertThat(makeOrders().placed).toEqual([]));
`,
	"src/Orders.ts": `import { Context, Schema } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";

export class OrderId extends Schema.String.annotate({ title: "Order" }) {}
export class Sold extends Schema.TaggedError<Sold>()("Sold", {}) {}
export class Orders extends Context.Service<Orders, { place(): void }>()("Orders") {}
export const Prices = defineService({ name: "Prices" });
export const createOrder = (item: string) => ({ item, price: { amount: 3 } });
export const makeOrderKey = (item: string) => \`order \${item}\` as string & { readonly brand: "OrderKey" };
export const makePlace = () => () => {};
export const makeOrders = () => ({ place: () => {} });
export const priceOf = (item: string) => item.length;
export const prisma = { order: { create: () => {} } };
`,
	"src/Panel.spec.tsx": `import { render } from "@testing-library/react";
import { orders } from "#test/orders.ts";

orders.it("shows a price", [], () => { render(<p>3</p>); }); // reported: Give the kit a verb that renders the component and a trait for the state it shows; use both in the story. See
`,
	"src/placing.spec.ts": `import { Effect, FileSystem, Schema } from "effect";
import * as SqlClient from "effect/sql/SqlClient";
import PgBoss from "pg-boss";
import { createPool } from "mysql2";
import { createId } from "ulid";
import { capitalize } from "es-toolkit";
import { makeCard } from "@shivaedev/test-story/cards.ts";
import { makeCheckout } from "@shivaedev/checkout";
import { OrderId, Orders, Prices, Sold, createOrder, makeOrderKey, makeOrders, makePlace, priceOf, prisma } from "./Orders.ts";
import { buildCart, orders, stocked } from "#test/orders.ts";

orders.it("places an order", [stocked], function* ({ place, serve }) {
	const card = makeCard();
	const Label = Schema.String.pipe(Schema.trim);
	yield* place(OrderId.make("one"), buildCart(), card, capitalize("tea"));
	yield* serve(Orders, Orders.of({ place }), new Sold({}));
	yield* place().pipe(Effect.provideService(Prices, { tea: 3 }));
});
orders.it("counts what it placed", [stocked], function* ({ place, placed, story }) {
	yield* place();
	const { order } = yield* placed();
	yield* assertThat(order.order.state).toBe("placed");
	yield* assertThat(story.engine.placed).toBe(1); // reported: Reads story.engine in a spec body. Move engine access and wiring into the story kit's verbs or traits in test-support/
});
orders.it("asks the service", [stocked], function* () {
	const service = yield* Orders; // reported: Reads a raw service handle
	yield* service.place();
	yield* (yield* Orders).place();
});
orders.it("asks the prices in a callback", [stocked], ({ afterRestart }) =>
	afterRestart(Effect.flatMap(Prices, (prices) => prices.of("tea"))), // reported
);
orders.it("asks the prices in a pipe", [stocked], ({ afterRestart }) =>
	afterRestart(Prices.pipe(Effect.map((prices) => prices.of("tea")))), // reported
);
orders.it("reads its files", [], function* () {
	const fs = yield* FileSystem.FileSystem; // reported
	yield* fs.readFileString("orders.txt");
});
orders.it("reads its table", [stocked], function* () {
	const sql = yield* SqlClient.SqlClient; // reported
	yield* sql.withTransaction(sql\`select 1\`);
});
orders.it("places in one transaction", [], function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql.withTransaction(Effect.void);
});
orders.it("wires its own engine", [stocked], function* () {
	const own = makeOrders(); // reported: Calls a production constructor
});
orders.it("wires a function", [stocked], () => makePlace()); // reported
orders.it("wires another package", [stocked], () => makeCheckout()); // reported
orders.it("writes a row", [stocked], () => prisma.order.create()); // reported
orders.it("starts a queue", [stocked], () => new PgBoss("postgres://localhost")); // reported
orders.it("opens a pool", [stocked], () => createPool("mysql://localhost")); // reported
orders.it("tells an action", [], ({ story }) => story.tell("tea is placed"));
orders.it("adds", [], () => assertThat(1 + 1).toBe(2)); // reported: Declares a story without traits whose body never references its verbs, its story or its test context. Drive the engine through one of the kit's verbs or traits. If the code under test is pure, move the test to placing.unit.spec.ts
orders.it("prices tea", [stocked], () => assertThat(priceOf("tea")).toBe(3));
orders.it("compares with an order", [stocked], () => assertThat(createOrder("tea").item).toBe(makeOrderKey("tea")));
orders.it("names an order", [stocked], ({ van }) => assertThat([createId(), van.engine]).toEqual(["one", "electric"]));
`,
	"src/test-support/orders.ts": `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const orders = storyKit({ name: "orders" });
export const stocked = orders.trait("stocked", "tea is in stock", () => {});
export const buildCart = () => ["tea"];
`,
};

ruleStory.it(
	"a story drives its engine through its kit, not through services, story.engine or constructors of its own",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(storyEngine);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
