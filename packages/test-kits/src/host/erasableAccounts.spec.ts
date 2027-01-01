import { expect } from "vitest";
import { letters, table } from "#test/letters.ts";

letters.it(
	"an app does not start in a story when one of its tables would hold up the deletion of an account, and the story names the column and the repair",
	[table(`create table drafts (id serial primary key, author text references "user" (id) on delete cascade)`)],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain(
			"Columns refer to a person, but no owned model covers them: public.drafts.author. If others still need the row",
		);
	},
);

letters.it(
	"a table that keeps its rows when the person goes does not stop the app",
	[table(`create table drafts (id serial primary key, last_changed_by text references "user" (id) on delete set null)`)],
	function* ({ refusal }) {
		expect(yield* refusal()).toBe("the app started");
	},
);

letters.it(
	"a name that would become null in a column that refuses null stops the app in a story, and the story names the column and the repair",
	[table(`create table drafts (id serial primary key, last_changed_by text not null references "user" (id) on delete set null)`)],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain(
			"ON DELETE SET NULL empties columns that refuse null: drafts.last_changed_by. Write Schema.NullOr in the model",
		);
	},
);
