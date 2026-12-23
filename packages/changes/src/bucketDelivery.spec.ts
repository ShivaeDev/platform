import { Effect } from "effect";
import { expect } from "vitest";
import { keyStory, rows } from "#test/keyStory.ts";

keyStory.it(
	"committing only alice's bucket refreshes the readers of her rows and of the whole table, and leaves bob's reader alone",
	[],
	function* ({ watch, inTransaction, record, refreshed }) {
		yield* watch("the whole table's reader", [rows.list]);
		yield* watch("alice's reader", [rows.bucket.userId("alice")]);
		yield* watch("bob's reader", [rows.bucket.userId("bob")]);

		yield* inTransaction(record([rows.bucket.userId("alice")]));

		expect(refreshed()).toStrictEqual(["alice's reader", "the whole table's reader"]);
	},
);

keyStory.it(
	"committing row 1 for alice in list 42 refreshes the readers of row 1, of alice's rows and of list 42, and leaves bob's reader alone",
	[],
	function* ({ watch, inTransaction, record, refreshed }) {
		yield* watch("row 1's reader", [rows.item(1)]);
		yield* watch("alice's reader", [rows.bucket.userId("alice")]);
		yield* watch("bob's reader", [rows.bucket.userId("bob")]);
		yield* watch("list 42's reader", [rows.bucket.listId(42)]);
		yield* inTransaction(
			Effect.gen(function* () {
				yield* record([rows.item(1), rows.bucket.userId("alice"), rows.bucket.listId(42)]);
				expect(refreshed()).toStrictEqual([]);
			}),
		);

		expect(refreshed()).toStrictEqual(["row 1's reader", "alice's reader", "list 42's reader"]);
	},
);

keyStory.it(
	"a throwing publication observer still lets both row 1's reader and alice's reader refresh after commit",
	[],
	function* ({ watch, inTransaction, record, refreshed, withThrowingPublicationObserver }) {
		yield* watch("row 1's reader", [rows.item(1)]);
		yield* watch("alice's reader", [rows.bucket.userId("alice")]);
		yield* withThrowingPublicationObserver(
			inTransaction(
				Effect.gen(function* () {
					yield* record([rows.item(1), rows.bucket.userId("alice")]);
					expect(refreshed()).toStrictEqual([]);
				}),
			),
		);

		expect(refreshed()).toStrictEqual(["row 1's reader", "alice's reader"]);
	},
);
