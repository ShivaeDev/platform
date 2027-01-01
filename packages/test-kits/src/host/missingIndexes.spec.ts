import { expect } from "vitest";
import { ownedRows, table } from "#test/ownedRows.ts";

const shelves = table(`create table shelves (id serial primary key, user_id text references "user" (id) on delete cascade)`);

ownedRows.it(
	"tests stop at a table whose rows belong to a person when no index starts with that person, and name the line to add",
	[shelves],
	function* ({ missingIndexes }) {
		expect(yield* missingIndexes()).toContain("create index on shelves (user_id)");
	},
);

ownedRows.it(
	"an index, a primary key and a key that is only set to null are left alone",
	[
		shelves,
		table("create index on shelves (user_id, id)"),
		table(`create table books (
			shelf_id integer references shelves (id) on delete cascade, position integer, lent_to text references "user" (id) on delete set null,
			primary key (shelf_id, position))`),
	],
	function* ({ missingIndexes }) {
		expect(yield* missingIndexes()).toBe("none");
	},
);

ownedRows.it(
	"the queue's own tables are left alone in an app that keeps them in a schema of another name",
	[table("alter schema pgboss rename to shop_jobs")],
	function* ({ missingIndexes }) {
		expect(yield* missingIndexes()).toBe("none");
	},
);
