import { Schema } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { readSql } from "#readSql.ts";
import { Book, bookKeys, books, twoBooks } from "#test/books.ts";
import { attempt } from "#test/outcome.ts";

const Shown = Schema.Struct(Book.fields);

books.it(
	"raw SQL finds a book by its room or number and gives both back decoded, although the table stores them as short codes",
	[twoBooks],
	function* () {
		yield* outcomes([
			[
				"in the kitchen",
				() => readSql(Shown)`select id, room, title from books where room = ${bookKeys.bucket.room("kitchen")}`,
				[{ id: 1, room: "kitchen", title: "Baking bread" }],
			],
			[
				"book 2",
				() => readSql(Shown)`select id, room, title from books where id = ${bookKeys.item(2)}`,
				[{ id: 2, room: "study", title: "Tax law" }],
			],
		]);
	},
);

books.it("raw SQL that forgets a column of its row is refused, and the refusal names the column", [twoBooks], function* () {
	yield* outcomes([["the books", () => attempt(readSql(Shown)`select id, title from books`), "failed with schema error at 0.room"]]);
});
