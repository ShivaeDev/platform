import { Schema } from "effect";
import { expect } from "vitest";
import { collection } from "@shivaedev/changes/keys.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { readerThrows, transactions, watching } from "#test/transactions.ts";

const orderKeys = collection("orders", Schema.Number);
const summaryKeys = collection("summary", Schema.String);
const NOT_OWNED = "died with transact cannot announce changes after a transaction it does not own; begin the outer transaction with transact";
const SETTLED = "died with @shivaedev/sql/transact: changes arrived after their transaction settled; record them before the transaction body returns";

transactions.it(
	"a saved order wakes its readers once, after it commits",
	[watching("orders", "orders:1", "orders:2", "summary")],
	function* ({ announce, announced, inTransaction, orders, saveOrder }) {
		yield* inTransaction(function* () {
			yield* saveOrder(1);
			yield* announce([orderKeys.item(1)]);
			yield* announce([orderKeys.item(2), orderKeys.list, summaryKeys.list, summaryKeys.list]);
			expect(yield* announced()).toStrictEqual([]);
		});

		yield* outcomes([
			["woken readers", () => announced(), ["orders:1", "orders", "orders:2", "summary"]],
			["stored orders", () => orders(), [1]],
			["an announcement outside a transaction", () => announce([summaryKeys.list]), undefined],
			["readers woken at once", () => announced(), ["summary"]],
		]);
	},
);

transactions.it(
	"a transaction that does not commit stores nothing and wakes nobody",
	[watching("orders")],
	function* ({ announce, announced, inTransaction, interruptAfter, interruptWhileWaiting, orders, rejects, saveOrder, writeNoteForMissingOrder }) {
		function* save() {
			yield* saveOrder(1);
			yield* announce([orderKeys.item(1)]);
		}

		yield* outcomes([
			[
				"its body fails",
				() =>
					inTransaction(function* () {
						yield* save();
						yield* rejects();
					}),
				"failed with rejected",
			],
			["its caller stops waiting", () => interruptAfter(save), "interrupted"],
			["its caller stops waiting for a free connection", () => interruptWhileWaiting(save), "interrupted"],
			[
				"PostgreSQL refuses a statement",
				() =>
					inTransaction(function* () {
						yield* save();
						yield* saveOrder(1);
					}),
				"failed with storage unavailable after a unique violation",
			],
			[
				"PostgreSQL refuses the COMMIT",
				() =>
					inTransaction(function* () {
						yield* save();
						yield* writeNoteForMissingOrder();
					}),
				"failed with storage unavailable after a constraint violation",
			],
			["stored orders", () => orders(), []],
			["woken readers", () => announced(), []],
		]);
	},
);

transactions.it(
	"without onSqlError the caller gets PostgreSQL's own error",
	[],
	function* ({ inUnmappedTransaction, saveOrder, writeNoteForMissingOrder }) {
		yield* outcomes([
			[
				"PostgreSQL refuses a statement",
				() =>
					inUnmappedTransaction(function* () {
						yield* saveOrder(1);
						yield* saveOrder(1);
					}),
				"failed with a unique violation (SQLSTATE 23505)",
			],
			[
				"PostgreSQL refuses the COMMIT",
				() =>
					inUnmappedTransaction(function* () {
						yield* writeNoteForMissingOrder();
					}),
				"failed with a constraint violation (SQLSTATE 23503)",
			],
		]);
	},
);

transactions.it(
	"a nested save waits for the outermost commit, and a nested failure drops only its own order",
	[watching("orders", "orders:1", "orders:2", "orders:3")],
	function* ({ announce, announced, inTransaction, orders, rejects, saveOrder }) {
		yield* inTransaction(function* () {
			yield* saveOrder(1);
			yield* announce([orderKeys.item(1)]);
			yield* inTransaction(function* () {
				yield* saveOrder(2);
				yield* announce([orderKeys.item(2)]);
			});
			yield* inTransaction(function* () {
				yield* saveOrder(3);
				yield* announce([orderKeys.item(3)]);
				yield* rejects();
			});
			expect(yield* announced()).toStrictEqual([]);
		});

		yield* outcomes([
			["woken readers", () => announced(), ["orders:1", "orders", "orders:2"]],
			["stored orders", () => orders(), [1, 2]],
		]);
	},
);

transactions.it(
	"work that meets somebody else's change runs once more and answers from what is there now",
	[watching("orders:1", "summary:first look")],
	function* ({ announce, announced, closeOrder, inContestedTransaction, orders, saveOrder }) {
		const saved = yield* inContestedTransaction({ saves: 1 }, function* (othersChange) {
			const found = yield* orders();
			yield* othersChange;
			if (found.includes(1)) {
				yield* announce([orderKeys.item(1)]);
				return "already there";
			}
			yield* announce([summaryKeys.item("first look")]);
			yield* saveOrder(1);
			return "saved";
		});
		const closed = yield* inContestedTransaction({ removes: 1 }, function* (othersChange) {
			const found = yield* orders();
			yield* othersChange;
			if (!found.includes(1)) {
				return "no such order";
			}
			yield* closeOrder(1);
			return "closed";
		});

		expect(saved).toStrictEqual({ answer: "already there", runs: 2 });
		expect(closed).toStrictEqual({ answer: "no such order", runs: 2 });
		yield* outcomes([
			["woken readers", () => announced(), ["orders:1"]],
			["stored orders", () => orders(), []],
		]);
	},
);

transactions.it(
	"a mistake of one's own is told after a second run, and a refusal of the application after the first",
	[],
	function* ({ inContestedTransaction, inTransaction, orders, rejects, saveOrder }) {
		const taken = yield* inContestedTransaction({ saves: 1 }, function* (othersChange) {
			yield* othersChange;
			yield* saveOrder(1);
		});
		const nested = yield* inContestedTransaction({ saves: 2 }, function* (othersChange) {
			yield* othersChange;
			return yield* inTransaction(function* () {
				yield* saveOrder(2);
			});
		});
		const refused = yield* inContestedTransaction({ saves: 3 }, function* (othersChange) {
			yield* othersChange;
			yield* rejects();
		});

		expect(taken).toStrictEqual({ answer: "failed with storage unavailable after a unique violation", runs: 2 });
		expect(nested).toStrictEqual({ answer: "failed with storage unavailable after a unique violation", runs: 1 });
		expect(refused).toStrictEqual({ answer: "failed with rejected", runs: 1 });
		expect(yield* orders()).toStrictEqual([1, 2, 3]);
	},
);

transactions.it(
	"an announcement that could never wait for a commit dies",
	[watching("orders")],
	function* ({ announce, announced, inForeignTransaction, inLeftoverFiber, inTransaction, orders, saveOrder }) {
		yield* outcomes([
			[
				"announced inside a transaction the application began itself",
				() =>
					inForeignTransaction(function* () {
						yield* announce([orderKeys.list]);
					}),
				NOT_OWNED,
			],
			[
				"transact inside a transaction the application began itself",
				() =>
					inForeignTransaction(function* () {
						return yield* inTransaction(function* () {
							yield* saveOrder(1);
						});
					}),
				NOT_OWNED,
			],
			[
				"announced after its transaction has committed",
				() =>
					inLeftoverFiber(function* () {
						yield* announce([orderKeys.list]);
					}),
				SETTLED,
			],
			[
				"an order saved by a transaction inside one that has committed",
				() =>
					inLeftoverFiber(function* () {
						return yield* inTransaction(function* () {
							yield* saveOrder(1);
							yield* announce([orderKeys.item(1)]);
						});
					}),
				SETTLED,
			],
			["stored orders", () => orders(), []],
			["woken readers", () => announced(), []],
		]);
	},
);

transactions.it(
	"each client's announcements wait for that client's own outermost commit",
	[watching("orders:1", "orders:2", "orders:3")],
	function* ({ announce, announced, announceForOther, inOtherTransaction, inTransaction, orders, otherOrders, rejects, saveOrder, saveOtherOrder }) {
		yield* inOtherTransaction(function* () {
			yield* inTransaction(function* () {
				yield* saveOrder(1);
				yield* announce([orderKeys.item(1)]);
				yield* announceForOther([orderKeys.item(2)]);
				yield* inOtherTransaction(function* () {
					yield* saveOtherOrder(3);
					yield* announce([orderKeys.item(3)]);
				});
			});
			expect(yield* announced()).toStrictEqual(["orders:1"]);
			yield* rejects();
		});

		yield* outcomes([
			["readers woken later", () => announced(), []],
			["orders on the main client", () => orders(), [1]],
			["orders on the other client", () => otherOrders(), []],
		]);
	},
);

transactions.it(
	"a caller that stops waiting during COMMIT still wakes the readers of what was stored",
	[watching("orders:1")],
	function* ({ announce, announced, interruptDuringCommit, orders, saveOrder }) {
		const ending = yield* interruptDuringCommit(function* () {
			yield* saveOrder(1);
			yield* announce([orderKeys.item(1)]);
		});

		expect(ending).toBe("interrupted");
		yield* outcomes([
			["stored orders", () => orders(), [1, 7]],
			["woken readers", () => announced(), ["orders:1"]],
		]);
	},
);

transactions.it(
	"a reader that throws after COMMIT is logged, and the order stays saved",
	[readerThrows("orders")],
	function* ({ announce, inTransaction, loggedErrors, orders, saveOrder }) {
		const ending = yield* inTransaction(function* () {
			yield* saveOrder(1);
			yield* announce([orderKeys.item(1)]);
		});

		expect(ending).toBe("committed");
		yield* outcomes([
			["stored orders", () => orders(), [1]],
			["logged errors", () => loggedErrors(), ["Error: reader threw (2 changes)"]],
		]);
	},
);
