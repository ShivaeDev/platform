import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { booksShelved, shelvedBooks } from "#test/shelvedBooks.ts";

shelvedBooks.it(
	"raw SQL finds a book by its room or number although the table stores both as short codes",
	[booksShelved("Baking bread", "Tax law")],
	function* ({ titleOf, titlesIn }) {
		yield* outcomes([
			["in the kitchen", () => titlesIn("kitchen"), ["Baking bread"]],
			["book 2", () => titleOf(2), ["Tax law"]],
		]);
	},
);
