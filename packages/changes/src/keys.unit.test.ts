import { Schema } from "effect";
import { expect, it } from "vitest";
import { collection, invalidationKeys, readKeys } from "#keys.ts";

const orders = collection("orders", Schema.Number);
const notes = collection("notes", Schema.String);

it("registers items precisely and invalidates an item together with its list, and a list together with everything in it", () => {
	expect(readKeys([orders.item(1), orders.list, orders.item(1)])).toStrictEqual(["orders:1", "orders:*", "orders"]);
	expect(invalidationKeys([orders.item(1), orders.item(2), notes.list])).toStrictEqual(["orders:1", "orders", "orders:2", "notes", "notes:*"]);
});
