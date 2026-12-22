import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeKeys } from "#test/changeKeys.ts";

const UNANNOUNCED = "unannounced writes to the table";
const ALL = ["record 1", "list 1", "owner alice"];

changeKeys.it(
	"the coverage check rolls back a raw write that its author forgot to announce",
	[],
	function* ({ checkAnnounced, insertRecord, insertRecordWithRawSql, record, storedRecords }) {
		function rawWrite(id: number, announces: readonly string[]) {
			return function* () {
				yield* insertRecordWithRawSql(id);
				yield* record(announces);
			};
		}

		yield* outcomes([
			["it announces only its record and declares nothing", () => checkAnnounced(rawWrite(1, ["record 1"])), UNANNOUNCED],
			["it declares its record and announces something else", () => checkAnnounced(rawWrite(1, ["another:domain"]), ["record 1"]), UNANNOUNCED],
			["it declares its lists and announces only its record", () => checkAnnounced(rawWrite(1, ["record 1"]), ALL), UNANNOUNCED],
			[
				"it hides behind a repository write to the same table",
				() =>
					checkAnnounced(function* () {
						yield* insertRecord(2, "bob");
						yield* insertRecordWithRawSql(100);
						yield* record(["the table"]);
					}),
				UNANNOUNCED,
			],
			["stored records", () => storedRecords(), []],
			["it declares and announces its record and lists", () => checkAnnounced(rawWrite(1, ALL), ALL), "succeeded"],
			["it declares and announces its record", () => checkAnnounced(rawWrite(50, ["record 50"]), ["record 50"]), "succeeded"],
			["records stored since", () => storedRecords(), [1, 50]],
		]);
	},
);

changeKeys.it("the coverage check accepts a repository write as it is", [], function* ({ announced, checkAnnounced, insertRecord }) {
	yield* outcomes([
		[
			"coverage",
			() =>
				checkAnnounced(function* () {
					yield* insertRecord(1, "alice");
				}),
			"succeeded",
		],
		["announced", () => announced(), ["list 1", "owner alice", "record 1", "the table"]],
	]);
});

changeKeys.it(
	"expectPublished names the difference between the expected and the published keys",
	[],
	function* ({ announced, expectingPublished, insertRecord, inTransaction, record, rejects, storedRecords }) {
		yield* outcomes([
			[
				"the keys of a saved record",
				() =>
					expectingPublished(ALL, function* () {
						yield* insertRecord(1, "alice");
					}),
				"succeeded",
			],
			["announced to the observer around it", () => announced(), ["list 1", "owner alice", "record 1", "the table"]],
			[
				"no keys for a transaction that rolls back",
				() =>
					expectingPublished([], function* () {
						yield* inTransaction(function* () {
							yield* insertRecord(1, "alice");
							yield* rejects();
						});
					}),
				"succeeded",
			],
			[
				"a missing key",
				() =>
					expectingPublished(["activity:missing"], function* () {
						yield* record(["activity:recent"]);
					}),
				'failed with Expected published keys ["activity:missing"]; actual published keys ["activity:recent"]',
			],
			["stored records", () => storedRecords(), [1]],
		]);
	},
);

changeKeys.it(
	"a capture tells what was recorded, dropped with a savepoint and published",
	[],
	function* ({ announced, discarded, insertRecord, inTransaction, recorded, rejects }) {
		const alice = ["list 1", "owner alice", "record 1", "the table"];
		const bob = ["list 2", "owner bob", "record 2", "the table"];

		yield* inTransaction(function* () {
			yield* insertRecord(1, "alice");
			yield* inTransaction(function* () {
				yield* insertRecord(2, "bob");
				yield* rejects();
			});
		});

		yield* outcomes([
			["recorded", () => recorded(), [alice, bob]],
			["discarded", () => discarded(), [bob]],
			["published", () => announced(), alice],
		]);
	},
);
