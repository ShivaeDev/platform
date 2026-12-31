import { Cause, Deferred, Effect, Exit, Fiber } from "effect";
import { SqlClient } from "effect/sql";
import type { Key } from "@shivaedev/changes/keys.ts";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import type { Body, Step } from "#test/body.ts";
import { attempt, outcomeOf } from "#test/outcome.ts";
import { postgresOptions } from "#test/postgres.ts";
import { onSqlError, Rejected, type TransactionEngine } from "#test/transactionEngine.ts";
import { invalidateOnCommit, transact } from "#transact.ts";

const HELD_ORDER = 7;

type OthersChange = { readonly removes: number } | { readonly saves: number };

function onClient(client: SqlClient.SqlClient) {
	return Effect.provideService(SqlClient.SqlClient, client);
}

function ending(exit: Exit.Exit<unknown, unknown>) {
	return Exit.isSuccess(exit) ? "committed" : outcomeOf(exit);
}

export function transactionVerbs({ announced, logs, main, orderRows, other, tables }: TransactionEngine, tell: (line: string) => void) {
	function transactOn<A, E, R>(client: SqlClient.SqlClient, effect: Effect.Effect<A, E, R>) {
		return transact(effect, { onSqlError }).pipe(onClient(client));
	}
	function ordersOn(client: SqlClient.SqlClient, table: string) {
		return Effect.map(client<{ readonly id: number }>`select id from ${client(table)} order by id`, (rows) => rows.map(({ id }) => id));
	}
	function saveOn(client: SqlClient.SqlClient, table: string, id: number) {
		return client`insert into ${client(table)} (id) values (${id})`;
	}
	function writeNote(orderId: number) {
		return main`insert into ${main(tables.notes)} (order_id) values (${orderId})`;
	}
	return {
		announce: (keys: readonly Key[]) =>
			Effect.suspend(() => {
				tell(`${JSON.stringify(keys)} is announced`);
				return invalidateOnCommit(keys);
			}),
		announced: () => Effect.sync(() => announced.splice(0)),
		announceForOther: (keys: readonly Key[]) =>
			Effect.suspend(() => {
				tell(`${JSON.stringify(keys)} is announced for the other client`);
				return invalidateOnCommit(keys).pipe(onClient(other));
			}),
		closeOrder: (id: number) =>
			Effect.suspend(() => {
				tell(`order ${id} is closed`);
				return orderRows.update({ id, state: "closed" });
			}),
		inContestedTransaction: <TStep extends Step, A>(change: OthersChange, body: (othersChange: Effect.Effect<void>) => Generator<TStep, A, never>) =>
			Effect.suspend(() => {
				let runs = 0;
				const others =
					"saves" in change ? saveOn(other, tables.orders, change.saves) : other`delete from ${other(tables.orders)} where id = ${change.removes}`;
				const once = Effect.suspend(() => {
					runs += 1;
					return runs === 1 ? Effect.asVoid(Effect.orDie(others)) : Effect.void;
				});
				tell(`the main client begins a transaction, and while it runs somebody else ${"saves" in change ? "saves" : "removes"} an order`);
				return Effect.map(
					attempt(
						transactOn(
							main,
							Effect.gen(() => body(once)),
						),
					),
					(answer) => ({ answer, runs }),
				);
			}),
		inForeignTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the main client begins sql.withTransaction, which transact does not own");
				return attempt(main.withTransaction(Effect.gen(body)));
			}),
		inLeftoverFiber: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.gen(function* () {
				tell("a fiber forked inside a transaction goes on once the transaction has committed");
				const committed = yield* Deferred.make<void>();
				const late = yield* transactOn(main, Effect.forkChild(Effect.andThen(Deferred.await(committed), Effect.gen(body))));
				yield* Deferred.succeed(committed, undefined);
				return yield* attempt(Fiber.join(late));
			}),
		inOtherTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the other client begins a transaction");
				return Effect.map(Effect.exit(transactOn(other, Effect.gen(body))), ending);
			}),
		inTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the main client begins a transaction");
				return Effect.map(Effect.exit(transactOn(main, Effect.gen(body))), ending);
			}),
		interruptAfter: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.gen(function* () {
				tell("the main client begins a transaction, and its caller stops waiting once the body has run");
				const ran = yield* Deferred.make<void>();
				const fiber = yield* Effect.forkChild(
					transactOn(main, Effect.andThen(Effect.gen(body), Effect.andThen(Deferred.succeed(ran, undefined), Effect.never))),
				);
				yield* Effect.raceFirst(Deferred.await(ran), Effect.asVoid(Fiber.await(fiber)));
				yield* Fiber.interrupt(fiber);
				return ending(yield* Fiber.await(fiber));
			}),
		interruptDuringCommit: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.gen(function* () {
				tell("the main client begins a transaction, and its caller stops waiting while PostgreSQL still works on the COMMIT");
				yield* saveOn(main, tables.orders, HELD_ORDER);
				// The deferred foreign key locks its order at COMMIT, so a session that holds the order holds the COMMIT.
				const lock = yield* heldLock(other`select id from ${other(tables.orders)} where id = ${HELD_ORDER} for update`).pipe(onClient(other));
				const backend = yield* Deferred.make<number>();
				const fiber = yield* Effect.gen(function* () {
					yield* Effect.gen(body);
					yield* writeNote(HELD_ORDER);
					const [row] = yield* main<{ readonly pid: number }>`select pg_backend_pid() as pid`;
					yield* Deferred.succeed(backend, row?.pid ?? -1);
				}).pipe((transaction) => transactOn(main, transaction), Effect.forkChild);
				const pid = yield* Deferred.await(backend);
				yield* observeUntil(
					other<{ readonly blocked: boolean }>`select cardinality(pg_blocking_pids(${pid})) > 0 as blocked`,
					([row]) => row?.blocked === true,
					"COMMIT to wait for the held order",
					{ clock: "test" },
				);
				yield* Effect.sync(() => fiber.interruptUnsafe());
				yield* lock.release;
				return ending(yield* Fiber.await(fiber));
			}).pipe(Effect.orDie),
		interruptWhileWaiting: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.gen(function* () {
				tell("every connection of the main client is taken, and a caller that waits for one stops waiting");
				yield* Effect.replicateEffect(main.reserve, postgresOptions.maxConnections);
				const fiber = yield* Effect.forkChild(transactOn(main, Effect.gen(body)), { startImmediately: true });
				yield* Fiber.interrupt(fiber);
				return ending(yield* Fiber.await(fiber));
			}).pipe(Effect.scoped),
		inUnmappedTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("the main client begins a transaction that maps no SqlError");
				return Effect.map(Effect.exit(transact(Effect.gen(body)).pipe(onClient(main))), ending);
			}),
		loggedErrors: () =>
			Effect.sync(() =>
				logs
					.filter(({ level }) => level === "Error")
					.map(({ annotations, cause }) => `${Cause.pretty(cause).split("\n")[0]} (${String(annotations.changes)} changes)`),
			),
		losesTheConnection: () =>
			Effect.gen(function* () {
				tell("PostgreSQL ends the transaction's connection, as a restart does");
				const [row] = yield* main<{ readonly pid: number }>`select pg_backend_pid() as pid`;
				yield* other`select pg_terminate_backend(${row?.pid ?? -1}, 5000)`;
			}),
		orders: () => ordersOn(main, tables.orders),
		otherOrders: () => ordersOn(other, tables.others),
		rejects: () =>
			Effect.suspend(() => {
				tell("the body rejects its work");
				return Effect.fail(new Rejected({ message: "rejected" }));
			}),
		saveOrder: (id: number) =>
			Effect.suspend(() => {
				tell(`order ${id} is saved`);
				return saveOn(main, tables.orders, id);
			}),
		saveOtherOrder: (id: number) =>
			Effect.suspend(() => {
				tell(`order ${id} is saved to the other client`);
				return saveOn(other, tables.others, id);
			}),
		writeNoteForMissingOrder: () =>
			Effect.suspend(() => {
				tell("a note is written for order 99, which does not exist, under a foreign key checked at COMMIT");
				return writeNote(99);
			}),
	};
}
