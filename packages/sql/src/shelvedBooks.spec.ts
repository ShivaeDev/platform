import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { booksShelved, shelvedBooks } from "#test/shelvedBooks.ts";

shelvedBooks.it(
	"raw SQL finds a book by its room or number and gives both back decoded, although the table stores them as short codes",
	[booksShelved("Baking bread", "Tax law")],
	function* ({ bookNumbered, booksIn }) {
		yield* outcomes([
			["in the kitchen", () => booksIn("kitchen"), [{ id: 1, room: "kitchen", title: "Baking bread" }]],
			["book 2", () => bookNumbered(2), [{ id: 2, room: "study", title: "Tax law" }]],
		]);
	},
);

shelvedBooks.it(
	"raw SQL that forgets a column of its row is refused, and the refusal names the column",
	[booksShelved("Baking bread", "Tax law")],
	function* ({ booksWithoutTheirRoom }) {
		yield* outcomes([["the books", () => booksWithoutTheirRoom(), 'refused: Missing key\n  at [0]["room"]']]);
	},
);
