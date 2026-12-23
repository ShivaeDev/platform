import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { shelf } from "#test/shelf.ts";

shelf.it("a story starts on the tables of its app and names their columns as the app does", [], function* ({ adds, books, migrations }) {
	yield* adds("Momo", 304);

	yield* outcomes([
		["books", books, [{ pageCount: 304, title: "Momo" }]],
		["migrations of the app", migrations, [{ name: "books" }]],
	]);
});
