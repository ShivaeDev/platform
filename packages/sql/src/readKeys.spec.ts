import { Array as Arr, Effect, Schema } from "effect";
import { expect } from "vitest";
import { collection, compositeId } from "@shivaedev/changes/keys.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { readSql } from "#readSql.ts";
import { attempt } from "#test/outcome.ts";
import { inWords, recordKeys, records } from "#test/records.ts";

const TABLE = ["records"];
const BEYOND_NUMBER = 9_007_199_254_740_993n;

records.it(
	"a read listens on the rows or lists its filter pins, and on the table when it pins none",
	[],
	function* ({ listened, numberedEntries, records: repository }) {
		const { aggregate, count, findById, findMany, findOne, latestPerGroup } = repository;
		const newest = { limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["listId"] } as const;
		function finding(where: NonNullable<Parameters<typeof findMany>[0]>["where"]) {
			return () => listened(findMany({ where: where ?? {} }));
		}

		yield* outcomes([
			["findById", () => listened(findById(1)), ["row 1"]],
			["an id beside a list", () => listened(findOne({ where: { id: 1, owner: "alice" } })), ["row 1"]],
			["several ids", finding({ id: { in: [1, 2] } }), ["row 1", "row 2"]],
			["no ids at all", finding({ id: { in: [] } }), []],
			["a list beside another column", finding({ listId: 1, slug: "draft" }), ["listId 1"]],
			[
				"two lists, where the owners are fewer",
				finding({ listId: { in: [1, 2, 3] }, owner: { in: ["alice", "bob"] } }),
				['owner "alice"', 'owner "bob"'],
			],
			["no filter", finding({}), TABLE],
			["a column nobody announces", finding({ slug: "draft" }), TABLE],
			["records without a list", finding({ listId: null }), TABLE],
			["list 1 or no list", finding({ listId: { in: [1, null] } }), TABLE],
			["a range of ids", finding({ id: { gt: 1 } }), TABLE],
			["count", () => listened(count({ where: { owner: "alice" } })), ['owner "alice"']],
			["aggregate", () => listened(aggregate({ aggregates: { rows: { count: "*" } }, groupBy: ["owner"], where: { listId: 1 } })), ["listId 1"]],
			["latestPerGroup", () => listened(latestPerGroup({ ...newest, where: { owner: "alice" } })), ['owner "alice"']],
			["a bigint id", () => listened(numberedEntries.findById(BEYOND_NUMBER)), [`row ${BEYOND_NUMBER}`]],
		]);
	},
);

records.it("a row with a two-part key is announced under the key its reader listens on", [], function* ({ listened, announced, entries, pages }) {
	const entry = { account: "cash", sequence: BEYOND_NUMBER };
	const page = { id: 1, ownerId: 2 };
	function announcing(write: Effect.Effect<unknown, unknown>) {
		return () => Effect.andThen(write, Effect.map(announced(), inWords));
	}

	yield* outcomes([
		["the entry", () => listened(entries.findById(entry)), [`row ["cash","${BEYOND_NUMBER}"]`]],
		["its insert", announcing(entries.insert(entry)), ["entries", `row ["cash","${BEYOND_NUMBER}"]`]],
		["the page", () => listened(pages.findById(page)), ['row ["1","2"]']],
		["its insert", announcing(pages.insertVoid({ ...page, name: "Draft" })), ["pages", 'row ["1","2"]']],
		["its update", announcing(pages.updateVoid({ ...page, lockVersion: 0, name: "Final" })), ["pages", 'row ["1","2"]']],
		["its delete", announcing(pages.delete(page, 1)), ["pages", 'row ["1","2"]']],
		["half a key", () => listened(pages.findMany({ where: { id: 1 } })), ["pages"]],
	]);
});

records.it("a read never listens on more than 1,000 keys", [], function* ({ listened, records: { findMany } }) {
	const owners = Arr.makeBy(1001, (index) => `owner ${index}`);
	const thousand = { in: owners.slice(1) };

	yield* outcomes([
		["1,000 owners", () => Effect.map(listened(findMany({ where: { owner: thousand } })), Arr.length), 1000],
		["1,001 owners", () => listened(findMany({ where: { owner: { in: owners } } })), TABLE],
		["1,001 owners in one list", () => listened(findMany({ where: { listId: 1, owner: { in: owners } } })), ["listId 1"]],
	]);
});

records.it("raw SQL listens on the keys it binds, and refuses a key that spans several columns", [], function* ({ listened }) {
	const Id = Schema.Struct({ id: Schema.Number });
	const drafts = collection("drafts", Schema.String);
	const refused =
		'died with readSql cannot bind the composite row drafts:["alice","draft"] as one parameter, because it spans several columns. Bind each column\'s value and declare the key in the query\'s reads.';

	yield* outcomes([
		[
			"an owner and a record",
			() => listened(readSql(Id)`select id from records where owner = ${recordKeys.bucket.owner("alice")} or id = ${recordKeys.item(1)}`),
			['owner "alice"', "row 1"],
		],
		["a two-part record", () => attempt(readSql(Id)`select id from records where slug = ${drafts.item(compositeId(["alice", "draft"]))}`), refused],
		["a two-part record from its text", () => attempt(readSql(Id)`select id from records where slug = ${drafts.item('["alice","draft"]')}`), refused],
	]);
});

records.it(
	"the trace of a query names the database that it asked, and a repository's spans name the table",
	[],
	function* ({ records: { findMany }, sql }) {
		const { spans, tracer } = yield* spanRecorder;
		const [database] = yield* sql`select current_database() as name`;

		yield* Effect.withTracer(findMany({}), tracer);

		yield* outcomes([
			["repository", spans.map(({ name }) => name), expect.arrayContaining(["records.findMany"])],
			["databases", [...new Set(spans.flatMap(({ attributes }) => attributes.get("db.namespace") ?? []))], [String(database?.name)]],
		]);
	},
);
