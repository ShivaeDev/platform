import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeKeys } from "#test/changeKeys.ts";

const ALL = ["record 1", "list 1", "owner alice"];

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
