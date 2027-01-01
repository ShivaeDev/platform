import { Array as Arr, Effect } from "effect";
import { expect } from "vitest";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { expectPublished } from "@shivaedev/test-kits/sql/testing.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { attempt } from "#test/outcome.ts";
import { inWords, recordKeys, records } from "#test/records.ts";
import { watched } from "#test/watched.ts";
import { announceNames, transact } from "#transact.ts";

const forAlice = { listId: 1, owner: "alice" };
const forBob = { listId: 2, owner: "bob" };
const TO_BOB = { updateColumns: ["listId", "owner"] } as const;

records.it(
	"a saved record wakes the readers of its list, its owner and itself after it commits, and nobody else",
	[],
	function* ({ records: { insert } }) {
		const { bucket, item } = recordKeys;
		const woken = yield* watched({
			"alice": bucket.owner("alice"),
			"bob": bucket.owner("bob"),
			"list 1": bucket.listId(1),
			"list 2": bucket.listId(2),
			"record 1": item(1),
			"record 2": item(2),
		});

		yield* transact(
			Effect.gen(function* () {
				yield* insert({ ...forAlice, slug: "first" });
				expect(woken()).toStrictEqual([]);
			}),
		);

		expect(woken().toSorted()).toStrictEqual(["alice", "list 1", "record 1"]);
	},
);

records.it(
	"a new record is announced to its list, its owner and the table, whichever way it is saved",
	[],
	function* ({ announced, records: { insert, insertMany, insertOrIgnore, insertVoid }, versioned }) {
		function saving(write: (row: { listId: number; owner: string; slug: string }) => Effect.Effect<unknown, unknown>) {
			return () => Effect.andThen(write({ ...forBob, slug: crypto.randomUUID() }), Effect.map(announced(), inWords));
		}
		const news = ["listId 2", 'owner "bob"', "records", expect.stringMatching(/^row \d+$/u)];

		yield* outcomes([
			["insert", saving(insert), news],
			["insertVoid", saving(insertVoid), news],
			["insertMany", saving((row) => insertMany([row])), news],
			["insertOrIgnore", saving(insertOrIgnore), news],
			["versioned insertVoid", saving(versioned.insertVoid), news],
			["versioned insertOrIgnore", saving(versioned.insertOrIgnore), news],
		]);
	},
);

records.it(
	"a record that changes hands is announced where it was and where it is now, and a write that changes nothing is not announced",
	[],
	function* ({ announced, records: rows, versioned }) {
		type Row = Effect.Success<ReturnType<typeof rows.insert>>;
		function changing(write: (toBob: Row) => Effect.Effect<unknown, unknown>) {
			return Effect.fnUntraced(function* () {
				const row = yield* rows.insert({ ...forAlice, slug: crypto.randomUUID() });
				yield* announced();
				yield* write({ ...row, ...forBob });
				return inWords(yield* announced()).map((word) => (word === `row ${row.id}` ? "the row" : word));
			});
		}
		const moved = ["listId 1", "listId 2", 'owner "alice"', 'owner "bob"', "records", "the row"];
		const gone = ["listId 1", 'owner "alice"', "records", "the row"];
		function inList(listId: number) {
			return { ...TO_BOB, updateWhere: { listId } };
		}

		yield* outcomes([
			["update", changing(rows.update), moved],
			["updateVoid", changing(rows.updateVoid), moved],
			["upsert", changing((row) => rows.upsert(row, TO_BOB)), moved],
			["upsertMany", changing((row) => rows.upsertMany([row], TO_BOB)), moved],
			["conditional upsert", changing((row) => rows.upsert(row, inList(1))), moved],
			["conditional upsertMany", changing((row) => rows.upsertMany([row], inList(1))), moved],
			["versioned update", changing((row) => versioned.update({ ...row, version: 0 })), moved],
			["versioned updateVoid", changing((row) => versioned.updateVoid({ ...row, version: 0 })), moved],
			["a record that leaves its list", changing((row) => rows.update({ ...row, ...forAlice, listId: null })), gone],
			["delete", changing(({ id }) => rows.delete(id)), gone],
			["versioned delete", changing(({ id }) => versioned.delete(id, 0)), gone],
			["insertOrIgnore of a taken slug", changing(rows.insertOrIgnore), []],
			["insertManyOrIgnore of a taken slug", changing((row) => rows.insertManyOrIgnore([row])), []],
			["an upsert whose condition does not hold", changing((row) => rows.upsert(row, inList(9))), []],
			["the delete of a missing record", changing(({ id }) => rows.delete(id + 1000)), []],
		]);
	},
);

records.it(
	"1,001 records take two statements and are all announced",
	[],
	function* ({ announced, records: { delete: remove, insertMany, insertManyOrIgnore, upsertMany } }) {
		const rows = Arr.makeBy(1002, (index) => ({ ...forAlice, slug: `record ${index}` }));
		function announcing(write: () => Effect.Effect<unknown, unknown>) {
			return Effect.fnUntraced(function* () {
				yield* write();
				const words = inWords(yield* announced());
				return [words.filter((word) => word.startsWith("row ")).length, ...words.filter((word) => !word.startsWith("row "))];
			});
		}
		const readers = ["listId 1", 'owner "alice"', "records"];

		yield* outcomes([
			["insertMany", announcing(() => insertMany(rows.slice(1))), [1001, ...readers]],
			["insertManyOrIgnore with one new record", announcing(() => insertManyOrIgnore(rows)), [1, ...readers]],
			["upsertMany", announcing(() => upsertMany(rows.slice(1), TO_BOB)), [1001, ...readers]],
			["delete by a filter", announcing(() => remove({ listId: 1 })), [1002, ...readers]],
		]);
	},
);

records.it(
	"expectPublished names the difference between the expected and the published keys",
	[],
	function* ({ announced, records: { count, insert } }) {
		const { bucket, item } = recordKeys;
		const row = { listId: 1, owner: "alice", slug: "first" };

		yield* outcomes([
			[
				"the keys of a saved record",
				() => expectPublished(invalidationKeys([item(1), bucket.listId(1), bucket.owner("alice")]))(insert(row)),
				{ id: 1 },
			],
			["announced to the observer around it", () => Effect.map(announced(), inWords), ["listId 1", 'owner "alice"', "records", "row 1"]],
			[
				"no keys for a transaction that rolls back",
				() => attempt(expectPublished([])(Effect.ignore(transact(Effect.andThen(insert({ ...row, slug: "second" }), Effect.fail("rejected")))))),
				undefined,
			],
			[
				"a missing key",
				() => attempt(expectPublished(["activity:missing"])(announceNames(["activity:recent"]))),
				'failed with Expected published keys ["activity:missing"]; actual published keys ["activity:recent"]',
			],
			["stored records", () => count({}), 1],
		]);
	},
);
