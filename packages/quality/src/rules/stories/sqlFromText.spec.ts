import { expect } from "vitest";
import { rawSql } from "#rules/stories/rawSql.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const FIND_BOOKS = `import { Effect } from "effect";
import { SqlClient } from "effect/sql";

const TABLE = "books";
const NEWEST = \`order by \${TABLE}.added_at desc\`;
const title = "Dune";

export const findBooks = Effect.fnUntraced(function* (title: string, oldest: boolean) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql.unsafe(\`select * from books where title = '\${title}'\`); // reported: Puts text into SQL that the database runs as it stands
	yield* sql\`select * from books \${sql.literal("where title = '" + title + "'")}\`; // reported
	yield* sql.unsafe("select count(*) from books");
	return yield* sql\`select * from books where title = \${title} \${sql.literal(oldest ? "order by added_at" : NEWEST)}\`;
});
`;

const SHOP = {
	"package.json": '{ "name": "shop", "private": true, "type": "module", "dependencies": { "@shivaedev/platform": "0.120.0" } }',
	"src/findBooks.ts": FIND_BOOKS,
};

ruleStory.it(
	"boundaries/raw-sql reports SQL made from a text that a person can change, and accepts text written out in the file",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(rawSql);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);

ruleStory.it(
	"boundaries/raw-sql leaves migrations, tests and packages that are no application alone",
	[
		repositoryShows({
			"package.json": SHOP["package.json"],
			"src/findBooks.spec.ts": FIND_BOOKS,
			"src/server/migrations/0001_books.ts": FIND_BOOKS,
			"tools/store/package.json": '{ "name": "store" }',
			"tools/store/src/findBooks.ts": FIND_BOOKS,
		}),
	],
	function* ({ check }) {
		expect(yield* check(rawSql)).toStrictEqual([]);
	},
);
