import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeFeed, feedListens, readersOf } from "#test/changeFeed.ts";

// Nineteen of these keys fill exactly 8,000 bytes, the first size that PostgreSQL refuses.
const WIDE_KEYS = [..."abcdefghijklmnopqrstuvwx"].map((letter) => `${letter}:${"é".repeat(208)}`);

const UNSENDABLE = "é".repeat(3998);

changeFeed.it(
	"a raw write reaches every process once it has committed",
	[feedListens(), readersOf("row 1", "list 10", "list 20")],
	function* ({ heard, inTransaction, sent, writerSaves }) {
		yield* inTransaction(function* () {
			yield* writerSaves(1, "shared");
			yield* outcomes([
				["heard before the commit", () => heard(), []],
				["sent before the commit", () => sent(), []],
			]);
		});

		yield* outcomes([
			["heard", () => heard(), ["row 1", "list 10"]],
			["sent", () => sent(), [["row 1", "the table", "list 10"]]],
		]);
	},
);

changeFeed.it(
	"a local writer wakes only the readers of its own process",
	[feedListens(), readersOf("list 10", "list 20", "list 30", "list 40")],
	function* ({ heardInAnyOrder, inTransaction, sent, writerSaves }) {
		yield* inTransaction(function* () {
			yield* writerSaves(1, "local");
			yield* writerSaves(2, "shared");
		});
		yield* outcomes([
			["heard", () => heardInAnyOrder(), ["list 10", "list 20"]],
			["sent", () => sent(), [["row 2", "the table", "list 20"]]],
		]);

		yield* inTransaction(function* () {
			yield* writerSaves(3, "local", "shared");
			yield* writerSaves(4, "shared", "local");
		});
		yield* outcomes([
			["rows recorded both ways are heard once", () => heardInAnyOrder(), ["list 30", "list 40"]],
			["and sent once", () => sent(), [["row 3", "the table", "list 30", "row 4", "list 40"]]],
		]);
	},
);

changeFeed.it(
	"a write that rolls back is heard by nobody",
	[feedListens(), readersOf("row 1", "row 2", "row 3")],
	function* ({ heard, inTransaction, rejects, sent, storedRows, writerSaves }) {
		yield* inTransaction(function* () {
			yield* writerSaves(1, "shared");
			yield* writerSaves(2, "local");
			yield* rejects();
		});
		yield* outcomes([
			["heard after a rollback", () => heard(), []],
			["sent after a rollback", () => sent(), []],
		]);

		yield* inTransaction(function* () {
			yield* writerSaves(1, "shared");
			yield* inTransaction(function* () {
				yield* writerSaves(2, "local");
				yield* writerSaves(3, "shared");
				yield* rejects();
			});
		});
		yield* outcomes([
			["heard after a nested rollback", () => heard(), ["row 1"]],
			["sent after a nested rollback", () => sent(), [["row 1", "the table", "list 10"]]],
			["stored rows", () => storedRows(), [1]],
		]);
	},
);

changeFeed.it(
	"keys too wide for one NOTIFY travel in several",
	[feedListens(), readersOf(...WIDE_KEYS)],
	function* ({ announce, heard, inTransaction, sent }) {
		yield* inTransaction(function* () {
			yield* announce(WIDE_KEYS);
		});

		yield* outcomes([
			["heard", () => heard(), WIDE_KEYS],
			["sent", () => sent(), [WIDE_KEYS.slice(0, 18), WIDE_KEYS.slice(18)]],
		]);
	},
);

changeFeed.it(
	"a key that NOTIFY cannot carry fails its transaction",
	[feedListens()],
	function* ({ announce, inTransaction, sent, storedRows, writerSaves }) {
		function saveAnnouncing(keys: readonly unknown[]) {
			return inTransaction(function* () {
				yield* writerSaves(1, "shared");
				yield* announce(keys);
			});
		}

		yield* outcomes([
			[
				"a key wider than one payload",
				() => saveAnnouncing(["orders", UNSENDABLE]),
				"failed with storage unavailable after A PostgreSQL invalidation key exceeds the NOTIFY payload limit",
			],
			[
				"a key that is an object",
				() => saveAnnouncing([{ id: 1 }]),
				"failed with storage unavailable after PostgreSQL invalidation keys must be strings or finite numbers",
			],
			["sent", () => sent(), []],
			["stored rows", () => storedRows(), []],
		]);
	},
);

changeFeed.it(
	"a write without a transaction reaches every process at once",
	[feedListens(), readersOf("row 1", "list 10", "list 20", UNSENDABLE)],
	function* ({ announce, heard, listenerLog, sent, writerSaves }) {
		yield* writerSaves(1, "shared");
		yield* outcomes([
			["heard", () => heard(), ["row 1", "list 10"]],
			["sent", () => sent(), [["row 1", "the table", "list 10"]]],
		]);

		yield* writerSaves(2, "local");
		yield* outcomes([
			["a local write is heard", () => heard(), ["list 20"]],
			["and not sent", () => sent(), []],
		]);

		yield* announce([UNSENDABLE]);
		yield* outcomes([
			["a key that cannot be sent is still heard here", () => heard(), [UNSENDABLE]],
			["sent", () => sent(), []],
			["logged", () => listenerLog(), [expect.stringContaining("exceeds the NOTIFY payload limit")]],
		]);
	},
);

changeFeed.it(
	"an announcement on another database stays in this process",
	[feedListens(), readersOf("invoices")],
	function* ({ announce, heard, inOtherTransaction, sent }) {
		yield* inOtherTransaction(function* () {
			yield* announce(["invoices"]);
		});

		yield* outcomes([
			["heard", () => heard(), ["invoices"]],
			["sent", () => sent(), []],
		]);
	},
);

changeFeed.it(
	"a command's sync token follows its keys, so a client never believes it is up to date too early",
	[feedListens(), readersOf("orders")],
	function* ({ anotherHostSends, heard, inTransaction, publishCommand, rejects }) {
		const tab = { client: "tab-a", id: 1 };

		yield* outcomes([
			["a command", () => publishCommand(["orders"], tab), "published"],
			["heard", () => heard(), ["orders", "sync token 1 of tab-a"]],
			["a command that changed nothing", () => publishCommand([], tab), "published"],
			["heard after it", () => heard(), ["sync token 1 of tab-a"]],
		]);

		yield* inTransaction(function* () {
			yield* publishCommand(["orders"], tab);
			expect(yield* heard()).toStrictEqual([]);
		});
		expect(yield* heard()).toStrictEqual(["orders", "sync token 1 of tab-a"]);

		yield* inTransaction(function* () {
			yield* publishCommand(["orders"], tab);
			yield* rejects();
		});
		yield* anotherHostSends('{"sync":{"client":"two words","id":1}}');
		yield* anotherHostSends('{"sync":{"client":"tab-a","id":0}}');
		expect(yield* heard()).toStrictEqual([]);
	},
);

changeFeed.it(
	"when keys are lost, every process reads everything again",
	[feedListens()],
	function* ({ anotherHostSends, heard, publishCommand, recoverCommand, sent }) {
		yield* outcomes([
			[
				"a command whose keys cannot travel",
				() => publishCommand([{}]),
				expect.stringContaining("PostgreSQL invalidation keys must be strings or finite numbers"),
			],
			["sent", () => sent(), []],
			["its recovery", () => recoverCommand(), undefined],
			["sent to every process", () => sent(), [['{"_tag":"Resync"}']]],
			["heard here at once and with the others", () => heard(), ["everything", "everything"]],
		]);

		yield* anotherHostSends('[{"id":1}]');
		expect(yield* heard()).toStrictEqual(["everything"]);
	},
);

changeFeed.it("the coverage check holds a raw writer to the changes it declares", [feedListens()], function* ({ checkCoverage, sent, storedRows }) {
	yield* outcomes([
		["recorded nowhere", () => checkCoverage(1), "failed with unannounced writes"],
		["sent", () => sent(), []],
		["recorded for every process", () => checkCoverage(2, "shared"), "succeeded"],
		["recorded for this process", () => checkCoverage(3, "local"), "succeeded"],
		["stored rows", () => storedRows(), [2, 3]],
	]);
});

changeFeed.it(
	"a migration's writes are heard after its batch commits",
	[feedListens()],
	function* ({ migrate, rejects, repositorySaves, sent, storedRows }) {
		yield* outcomes([
			[
				"a migration",
				() =>
					migrate("1_seed", function* () {
						yield* repositorySaves(1);
						expect(yield* sent()).toStrictEqual([]);
					}),
				"succeeded",
			],
			["sent", () => sent(), [["the table", "row 1", "list 10"]]],
			[
				"a failing migration",
				() =>
					migrate("2_rejected", function* () {
						yield* repositorySaves(2);
						yield* rejects();
					}),
				'failed with a failed migration: Migration "2_rejected" failed',
			],
			["sent after it", () => sent(), []],
			["stored rows", () => storedRows(), [1]],
		]);
	},
);
