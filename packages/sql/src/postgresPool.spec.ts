import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pool } from "#test/pool.ts";

pool.it("a batch saves all of its orders or none", [], function* ({ batchOrders, storedOrders }) {
	yield* outcomes([
		["a batch with a duplicate", () => batchOrders([1, 1]), "failed with a unique violation (SQLSTATE 23505)"],
		["stored orders", () => storedOrders(), []],
		["a batch of two", () => batchOrders([1, 2]), "succeeded"],
		["orders stored since", () => storedOrders(), [1, 2]],
	]);
});

pool.it("a text read shows PostgreSQL's own text and the transaction's own rows", [], function* ({ amountAsText, ordersAsTextInsideTransaction }) {
	yield* outcomes([
		["an amount", () => amountAsText("1.50"), { names: ["amount"], values: [["1.50"]] }],
		["an order that is not committed yet", () => ordersAsTextInsideTransaction(), [["7"]]],
	]);
});

pool.it("the trace of a query names the database that it asked", [], function* ({ databaseAskedAndTraced }) {
	const { asked, traced } = yield* databaseAskedAndTraced();

	expect(traced).toStrictEqual([asked]);
});
