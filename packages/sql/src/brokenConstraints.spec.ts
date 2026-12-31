import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { asItemError, items, originalStored } from "#test/items.ts";
import { attempt } from "#test/outcome.ts";
import { transact } from "#transact.ts";

const mapped = transact({ onSqlError: asItemError });

items.it(
	"a broken constraint gives the application's own error, and the whole transaction is undone",
	[originalStored],
	function* ({ items: { findMany, insertVoid }, sql }) {
		function saving(...rows: readonly Parameters<typeof insertVoid>[0][]) {
			return () => attempt(mapped(Effect.forEach(rows, (row) => insertVoid(row))));
		}

		yield* outcomes([
			["a taken name", saving({ name: "Must roll back", quantity: 2 }, { name: "Original", quantity: 3 }), "failed with name taken"],
			["a missing parent", saving({ name: "Orphan", parentId: -1, quantity: 1 }), "failed with parent missing"],
			["a negative quantity", saving({ name: "Invalid", quantity: -1 }), "failed with invalid quantity"],
			[
				"a shelf that another item reaches",
				saving({ name: "Wide", quantity: 1, shelf: 1 }, { name: "Too close", quantity: 1, shelf: 2 }),
				"failed with shelf taken",
			],
			["a constraint whose name PostgreSQL cuts off", saving({ name: "n".repeat(41), quantity: 1 }), "failed with name too long"],
			[
				"a failure without a constraint of its own",
				() => attempt(Effect.mapError(sql`insert into items (name) values ('No quantity')`, asItemError)),
				"failed with storage unavailable",
			],
			["items", () => findMany({}), [{ name: "Original" }]],
		]);
	},
);

items.it(
	"a person who waits for someone taking the same name is told that it is taken",
	[],
	function* ({ items: { findMany, insert, insertVoid }, whileUncommitted }) {
		const second = mapped(Effect.andThen(insertVoid({ name: "Must roll back", quantity: 2 }), insertVoid({ name: "Shared", quantity: 3 })));

		yield* outcomes([
			["the transaction that waited", () => whileUncommitted(insert({ name: "Shared", quantity: 1 }), second), "failed with name taken"],
			["items", () => findMany({}), [{ name: "Shared", quantity: 1 }]],
		]);
	},
);
