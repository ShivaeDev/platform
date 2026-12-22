import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { readKeys } from "#test/readKeys.ts";

const SPANS_COLUMNS = "as one parameter, because it spans several columns. Bind each column's value and declare the key in the query's reads.";

readKeys.it("a read listens on the rows or lists its filter pins, and on the table when it pins none", [], function* ({ read }) {
	yield* outcomes([
		["findById", () => read({ call: "findById", id: 1 }), "record 1"],
		["an id beside a list", () => read({ call: "findOne", where: { id: 1, owner: "alice" } }), "record 1"],
		["several ids", () => read({ call: "findMany", where: { id: { in: [1, 2] } } }), "record 1, record 2"],
		["no ids at all", () => read({ call: "findMany", where: { id: { in: [] } } }), "nothing"],
		["a list beside another column", () => read({ call: "findMany", where: { listId: 1, slug: "draft" } }), "listId 1"],
		[
			"two lists, where the owners are fewer",
			() => read({ call: "findMany", where: { listId: { in: [1, 2, 3] }, owner: { in: ["alice", "bob"] } } }),
			'owner "alice", owner "bob"',
		],
		["no filter", () => read({ call: "findMany" }), "the table"],
		["a column nobody announces", () => read({ call: "findMany", where: { slug: "draft" } }), "the table"],
		["records without a list", () => read({ call: "findMany", where: { listId: null } }), "the table"],
		["a range of ids", () => read({ call: "findMany", where: { id: { gt: 1 } } }), "the table"],
		["count", () => read({ call: "count", where: { owner: "alice" } }), 'owner "alice"'],
		["aggregate", () => read({ call: "aggregate", where: { listId: 1 } }), "listId 1"],
		["latestPerGroup", () => read({ call: "latestPerGroup", where: { owner: "alice" } }), 'owner "alice"'],
		["a bigint id", () => read({ call: "findEntryBySequence" }), "record 9007199254740993"],
		["select", () => read({ call: "select", where: { id: 1 } }), "record 1"],
	]);
});

readKeys.it("a row with a two-part key is announced under the key its reader listens on", [], function* ({ announcedWhen, read }) {
	yield* outcomes([
		["the cash entry", () => read({ call: "findCashEntry" }), 'record ["cash","9007199254740993"]'],
		["its insert", () => announcedWhen("the cash entry is inserted"), ['record ["cash","9007199254740993"]']],
		["the owned row", () => read({ call: "findOwnedRow", id: 1, ownerId: 2 }), 'record ["1","2"]'],
		["its insert", () => announcedWhen("the owned row is inserted"), ['record ["1","2"]']],
		["its update", () => announcedWhen("the owned row is updated"), ['record ["1","2"]']],
		["its delete", () => announcedWhen("the owned row is deleted"), ['record ["1","2"]']],
		["half a key", () => read({ call: "findOwnedRows", where: { id: 1 } }), "the table"],
	]);
});

readKeys.it("a diary read listens on one owner's day only when it pins both", [], function* ({ read }) {
	yield* outcomes([
		["alice's day 1", () => read({ call: "findDiaryEntries", where: { day: 1, ownerId: "alice" } }), 'ownerDay ["alice","1"]'],
		[
			"two days of two owners",
			() => read({ call: "findDiaryEntries", where: { day: { in: [1, 2] }, ownerId: { in: ["alice", "bob"] } } }),
			'ownerDay ["alice","1"], ownerDay ["alice","2"], ownerDay ["bob","1"], ownerDay ["bob","2"]',
		],
		["all of alice", () => read({ call: "findDiaryEntries", where: { ownerId: "alice" } }), 'ownerId "alice"'],
		["alice without a day", () => read({ call: "findDiaryEntries", where: { day: null, ownerId: "alice" } }), 'ownerId "alice"'],
		[
			"alice's day 1 or without a day",
			() => read({ call: "findDiaryEntries", where: { day: { in: [1, null] }, ownerId: "alice" } }),
			'ownerId "alice"',
		],
		["day 1 of everybody", () => read({ call: "findDiaryEntries", where: { day: 1 } }), "the table"],
	]);
});

readKeys.it("a read that would listen on more than 1,000 keys listens on fewer, wider ones", [], function* ({ read }) {
	const thousand = ["alice", "bob"].flatMap((owner) => Array.from({ length: 500 }, (_, index) => `ownerDay ["${owner}","${index + 1}"]`));

	yield* outcomes([
		["500 days of two owners", () => read({ call: "findDiaryDays", days: 500, owners: ["alice", "bob"] }), thousand.join(", ")],
		["501 days of two owners", () => read({ call: "findDiaryDays", days: 501, owners: ["alice", "bob"] }), 'ownerId "alice", ownerId "bob"'],
		["1,001 owners", () => read({ call: "findDiaryOwners", owners: 1001 }), "the table"],
	]);
});

readKeys.it("raw SQL listens on the keys it binds, and refuses a key that spans several columns", [], function* ({ read }) {
	yield* outcomes([
		["an owner and a record", () => read({ call: "readSql", id: 1, owner: "alice" }), 'owner "alice", record 1'],
		[
			"a tuple bucket",
			() => read({ call: "readSqlBySlug", key: "a tuple bucket key" }),
			`refuses: readSql cannot bind the tuple bucket drafts.ownerSlug ["alice","draft"] ${SPANS_COLUMNS}`,
		],
		[
			"a two-part record",
			() => read({ call: "readSqlBySlug", key: "a composite row key" }),
			`refuses: readSql cannot bind the composite row drafts:["alice","draft"] ${SPANS_COLUMNS}`,
		],
		[
			"a two-part record from its text",
			() => read({ call: "readSqlBySlug", key: "a composite row key from a string id" }),
			`refuses: readSql cannot bind the composite row drafts:["alice","draft"] ${SPANS_COLUMNS}`,
		],
	]);
});
