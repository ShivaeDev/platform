import { expect } from "vitest";
import { lists, members } from "#test/keyedLists.ts";
import { letters, saysWhatBecomesOfIt, table } from "#test/letters.ts";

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

const LISTS = table("create table lists (id text primary key, name text not null, user_id text not null)");

letters.it(
	"an app does not start in a story when a table names its person like the others but nobody marked whose it is",
	[LISTS, lists, table("create table drafts (id text primary key, user_id text not null)")],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("leaves its rows behind:\ndrafts.user_id\nMark the column with owner");
	},
);

const MEMBERS = table("create table members (user_id text primary key, club_id text not null)");

letters.it(
	"an app does not start in a story when people share a club and nothing says what becomes of it without them",
	[MEMBERS, members],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("which a group shares:\nmembers\nNo registration says what then happens");
	},
);

letters.it("an app that says what becomes of a club when an account goes starts", [MEMBERS, members, saysWhatBecomesOfIt], function* ({ refusal }) {
	expect(yield* refusal()).toBe("the app started");
});
