import { expect } from "vitest";
import { keptDeletedLists, lists, listsWithUndo } from "#test/keyedLists.ts";
import { letters, table } from "#test/letters.ts";
import { numberedOrders, ordersTwice } from "#test/numberedOrders.ts";

letters.it(
	"an app does not start in a story when a repository names a key that no constraint backs, and the story names the columns and the repair",
	[table(`create table "order" (id serial primary key, customer_name text not null, number integer not null)`), numberedOrders],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain(
			"order: an insert cannot meet the stored row by (customer_name, number). Unique are (id). Repair conflictColumns, or add a unique constraint on exactly these columns.",
		);
	},
);

letters.it(
	"an app does not start in a story when two of its repositories describe one table in two ways",
	[
		table(`create table "order" (id serial primary key, customer_name text not null, number integer not null, unique (number, customer_name))`),
		ordersTwice,
	],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("order: two repositories describe it in two ways");
	},
);

letters.it(
	"a repository whose keys the table keeps unique does not stop the app",
	[
		table(`create table "order" (id serial primary key, customer_name text not null, number integer not null, unique (number, customer_name))`),
		numberedOrders,
	],
	function* ({ refusal }) {
		expect(yield* refusal()).toBe("the app started");
	},
);

const LISTS = table("create table lists (id text primary key, name text not null, user_id text not null)");

letters.it(
	"lists that a migration keeps for Undo are not deleted for good by a repository that forgot to say so",
	[LISTS, keptDeletedLists, lists],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain(
			"lists: a migration keeps its deleted rows, but this repository deletes them for good. Add keepsDeleted: true.",
		);
	},
);

letters.it("lists that somebody can take back name the migration that is missing", [LISTS, listsWithUndo], function* ({ refusal }) {
	expect(yield* refusal()).toContain('no migration prepared the table. Add one with keepDeleted("lists").');
});

letters.it(
	"lists that each person numbers are repaired by their primary key and not by a constraint that other people's ids would break",
	[table("create table lists (id text, name text not null, user_id text, primary key (user_id, id))"), lists],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("Unique are (id, user_id). Write the primary key of the table as idColumn.");
	},
);

letters.it(
	"a key that may be empty is named as that",
	[table("create table lists (id text unique, name text not null, user_id text not null)"), lists],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("That key may be empty: make its columns not null in a migration.");
	},
);

letters.it(
	"a table whose primary key is a secret is told to take an id, because a secret cannot be idColumn",
	[table("create table lists (token text primary key, id text not null, name text not null, user_id text not null)"), lists],
	function* ({ refusal }) {
		expect(yield* refusal()).toContain("When that key is a secret, give the table an id in a migration.");
	},
);
