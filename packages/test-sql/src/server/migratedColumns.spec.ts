import { expect } from "vitest";
import { columns, itemsTable } from "#test/columns.ts";

columns.it("the columns of a table come with their exact types, and a dropped column is gone", [itemsTable], function* ({ dropColumn, readColumns }) {
	expect(yield* readColumns()).toStrictEqual([
		{ name: "id", type: "integer" },
		{ name: "removed", type: "boolean" },
		{ name: "unit_price", type: "numeric(10,2)" },
	]);

	yield* dropColumn();

	expect(yield* readColumns()).toStrictEqual([
		{ name: "id", type: "integer" },
		{ name: "unit_price", type: "numeric(10,2)" },
	]);
});
