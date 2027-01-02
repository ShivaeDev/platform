import { Data, Deferred, Effect, Fiber, Schema } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { expect } from "vitest";
import { collection } from "@shivaedev/changes/keys.ts";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { elsewhere } from "#test/elsewhere.ts";
import { orderKeys, orders } from "#test/orders.ts";
import { attempt, failureOf } from "#test/outcome.ts";
import { throwingReader, watched } from "#test/watched.ts";
import { invalidateOnCommit, transact } from "#transact.ts";

const summary = collection("summary", Schema.String);
const TAKEN = "failed with unique violation (SQLSTATE 23505)";
const NO_SUCH_ORDER = "failed with constraint error (SQLSTATE 23503)";

class Rejected extends Data.TaggedError("Rejected") {}
class Unavailable extends Data.TaggedError("Unavailable")<{ readonly message: string }> {}

const AS_UNAVAILABLE = { onSqlError: (error: unknown) => new Unavailable({ message: `unavailable: ${failureOf(error)}` }) };

type Work = Effect.Effect<unknown, unknown, Reactivity.Reactivity | SqlClient.SqlClient>;

function order(id: number) {
	return { id, state: "open" };
}

orders.it("a saved order wakes its readers once, after it commits", [], function* ({ orders: { findMany, insert } }) {
	const woken = yield* watched({ "order 1": orderKeys.item(1), "order 2": orderKeys.item(2), "summary": summary.list, "the list": orderKeys.list });

	yield* transact(
		Effect.gen(function* () {
			yield* insert(order(1));
			yield* invalidateOnCommit([orderKeys.item(2), orderKeys.list, summary.list, summary.list]);
			expect(woken()).toStrictEqual([]);
		}),
	);

	yield* outcomes([
		["woken readers", () => woken().toSorted(), ["order 1", "order 2", "summary", "the list"]],
		["stored orders", () => findMany({}), [order(1)]],
		["an announcement outside a transaction", () => invalidateOnCommit([summary.list]), undefined],
		["readers woken at once", woken, ["summary"]],
	]);
});

orders.it("a transaction that does not commit stores nothing and wakes nobody", [], function* ({ announced, orders: { findMany, insert }, sql }) {
	const save = insert(order(1));
	const saved = yield* Deferred.make<void>();

	yield* outcomes([
		["its body fails", () => attempt(transact(Effect.andThen(save, Effect.fail(new Rejected())))), "failed with rejected"],
		["PostgreSQL refuses a statement", () => attempt(transact(Effect.andThen(save, save))), TAKEN],
		["PostgreSQL refuses the COMMIT", () => attempt(transact(Effect.andThen(save, sql`insert into notes (order_id) values (99)`))), NO_SUCH_ORDER],
		[
			"its caller stops waiting",
			() => Effect.raceFirst(transact(Effect.andThen(save, Effect.andThen(Deferred.succeed(saved, undefined), Effect.never))), Deferred.await(saved)),
			undefined,
		],
		[
			"its caller stops waiting for a free connection",
			() => Effect.scoped(Effect.andThen(Effect.replicateEffect(sql.reserve, 6), Effect.raceFirst(Effect.asVoid(transact(save)), Effect.yieldNow))),
			undefined,
		],
		["stored orders", () => findMany({}), []],
		["announced", () => announced(), []],
	]);
});

orders.it(
	"with onSqlError the caller gets its own error, also when the connection is lost, and the next save works",
	[],
	function* ({ orders: { findMany, insert }, sql }) {
		const other = yield* elsewhere();
		const connectionEnds = Effect.flatMap(
			sql`select pg_backend_pid() as pid`,
			([backend]) => other.sql`select pg_terminate_backend(${backend?.pid}, 5000)`,
		);
		function saving(...steps: readonly Effect.Effect<unknown, unknown>[]) {
			return () => attempt(Effect.asVoid(transact(Effect.all(steps), AS_UNAVAILABLE)));
		}
		// PostgreSQL's last words may or may not arrive before the socket closes.
		const lost = expect.stringContaining("failed with unavailable: ");

		yield* outcomes([
			["PostgreSQL refuses a statement", saving(insert(order(1)), insert(order(1))), "failed with unavailable: unique violation (SQLSTATE 23505)"],
			[
				"PostgreSQL refuses the COMMIT",
				saving(sql`insert into notes (order_id) values (99)`),
				"failed with unavailable: constraint error (SQLSTATE 23503)",
			],
			["the connection ends before a statement", saving(connectionEnds, insert(order(1))), lost],
			["the connection ends before the COMMIT", saving(insert(order(1)), connectionEnds), lost],
			["the connection ends and the body fails", saving(connectionEnds, Effect.fail(new Rejected())), "failed with rejected"],
			["the next save", saving(insert(order(2))), undefined],
			["stored orders", () => findMany({}), [order(2)]],
		]);
	},
);

orders.it(
	"a nested save waits for the outermost commit, and a nested failure drops only its own order",
	[],
	function* ({ announced, orders: { findMany, insert } }) {
		yield* transact(
			Effect.gen(function* () {
				yield* insert(order(1));
				yield* transact(insert(order(2)));
				yield* attempt(transact(Effect.andThen(insert(order(3)), Effect.fail(new Rejected()))));
				expect(yield* announced()).toStrictEqual([]);
			}),
		);

		yield* outcomes([
			["announced", () => announced(), ["orders", "orders:1", "orders:2"]],
			["stored orders", () => findMany({}), [order(1), order(2)]],
		]);
	},
);

orders.it(
	"work that meets somebody else's change runs once more and answers from what is there now",
	[],
	function* ({ announced, orders: { findMany, insert, update } }) {
		const other = yield* elsewhere();
		const othersSave = yield* Effect.cached(other.sql`insert into orders (id) values (1)`);
		const othersRemove = yield* Effect.cached(other.sql`delete from orders`);
		const save = Effect.gen(function* () {
			const found = yield* findMany({});
			yield* othersSave;
			yield* invalidateOnCommit([summary.item(`saw ${found.length}`)]);
			return found.length > 0 ? "already there" : yield* insert(order(1));
		});
		const close = Effect.gen(function* () {
			const found = yield* findMany({});
			yield* othersRemove;
			return found.length === 0 ? "no such order" : yield* update({ id: 1, state: "closed" });
		});

		yield* outcomes([
			["saved", () => transact(save), "already there"],
			["announced", () => announced(), ["summary:saw 1", "summary"]],
			["closed", () => transact(close), "no such order"],
			["stored orders", () => findMany({}), []],
		]);
	},
);

orders.it(
	"a mistake of one's own is told after a second run, and a refusal of the application or a nested clash after the first",
	[],
	function* ({ orders: { insert } }) {
		yield* insert(order(1));
		function runsOf(work: Work) {
			return Effect.fnUntraced(function* () {
				let runs = 0;
				const counted = Effect.suspend(() => {
					runs += 1;
					return work;
				});
				const answer = yield* attempt(transact(counted));
				return { answer, runs };
			});
		}

		yield* outcomes([
			["an order that exists", runsOf(insert(order(1))), { answer: TAKEN, runs: 2 }],
			["the same in a nested transaction", () => attempt(transact(runsOf(insert(order(1)))())), { answer: TAKEN, runs: 1 }],
			["the same, where the code around it dies of a failure", () => Effect.map(runsOf(Effect.orDie(insert(order(1))))(), ({ runs }) => runs), 2],
			["a refusal", runsOf(Effect.fail(new Rejected())), { answer: "failed with rejected", runs: 1 }],
		]);
	},
);

orders.it("an announcement that could never wait for a commit dies", [], function* ({ announced, orders: { findMany, insert }, sql }) {
	const announce = invalidateOnCommit([orderKeys.list]);
	function inForeignTransaction(work: Work) {
		return () => attempt(sql.withTransaction(work));
	}
	function onceCommitted(work: Work) {
		return Effect.fnUntraced(function* () {
			const committed = yield* Deferred.make<void>();
			const late = yield* transact(Effect.forkChild(Effect.andThen(Deferred.await(committed), work)));
			yield* Deferred.succeed(committed, undefined);
			return yield* attempt(Fiber.join(late));
		});
	}
	const notOwned = "died with transact cannot announce changes after a transaction it does not own; begin the outer transaction with transact";
	const settled =
		"died with @shivaedev/sql/transact: changes arrived after their transaction settled; record them before the transaction body returns";

	yield* outcomes([
		["announced inside a transaction the application began itself", inForeignTransaction(announce), notOwned],
		["transact inside a transaction the application began itself", inForeignTransaction(transact(insert(order(1)))), notOwned],
		["announced after its transaction has committed", onceCommitted(announce), settled],
		["saved by a transaction inside one that has committed", onceCommitted(transact(insert(order(1)))), settled],
		["stored orders", () => findMany({}), []],
		["announced", () => announced(), []],
	]);
});

orders.it(
	"each client's announcements wait for that client's own outermost commit",
	[],
	function* ({ announced, orders: { findMany, insert }, sql }) {
		const other = yield* elsewhere();
		const inner = Effect.gen(function* () {
			yield* insert(order(1));
			yield* other.on(invalidateOnCommit([orderKeys.item(2)]));
			yield* other.on(transact(Effect.andThen(other.sql`insert into orders (id) values (3)`, invalidateOnCommit([orderKeys.item(3)]))));
		}).pipe(transact(), Effect.provideService(SqlClient.SqlClient, sql));

		const outer = Effect.andThen(
			inner,
			Effect.flatMap(announced(), (keys) => Effect.fail(new Error(`rejected once it heard ${keys.join(", ")}`))),
		);

		yield* outcomes([
			["the other client's transaction", () => attempt(other.on(transact(outer))), "failed with rejected once it heard orders, orders:1"],
			["announced later", () => announced(), []],
			["stored orders", () => findMany({}), [order(1)]],
		]);
	},
);

orders.it(
	"a caller that stops waiting during COMMIT still wakes the readers of what was stored",
	[],
	function* ({ announced, orders: { findMany, insert }, sql }) {
		yield* sql`insert into orders (id) values (7)`;
		// The foreign key of a note locks its order at COMMIT, so a session that holds the order holds the COMMIT.
		const holder = yield* heldLock(sql`select id from orders where id = 7 for update`);
		const caller = yield* Effect.forkChild(transact(Effect.andThen(insert(order(1)), sql`insert into notes (order_id) values (7)`)));
		yield* waitForBlockedSessions(holder.pid);

		yield* Effect.sync(() => caller.interruptUnsafe());
		yield* holder.release;

		yield* outcomes([
			["the caller", () => attempt(Fiber.join(caller)), "interrupted"],
			["stored orders", () => findMany({}), [order(7), order(1)]],
			["announced", () => announced(), ["orders", "orders:1"]],
		]);
	},
);

orders.it("a reader that throws after COMMIT is logged, and the order stays saved", [], function* ({ errors, orders: { findMany, insert } }) {
	yield* throwingReader(orderKeys.list);

	yield* transact(insert(order(1)));

	yield* outcomes([
		["stored orders", () => findMany({}), [order(1)]],
		["logged", () => errors(), [expect.stringMatching(/reader threw \{"changes":2/u)]],
	]);
});
