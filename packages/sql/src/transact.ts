import { Context, Effect } from "effect";
import { dual } from "effect/Function";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { isSqlError, type SqlError } from "effect/sql/SqlError";
import { type BeforeCommit as CommitHook, makeChannel } from "@shivaedev/changes/channel.ts";
import { invalidationKeys, type Key } from "@shivaedev/changes/keys.ts";
import type { Publish } from "@shivaedev/changes/publish.ts";
import { changedUnderneath } from "#changedUnderneath.ts";
import { type Invalidation, keysOf } from "#invalidation.ts";

export interface AnnouncementOptions {
	readonly publication?: "local" | "shared";
}

type Services = SqlClient.SqlClient | Reactivity.Reactivity;

export type Observer = (published: readonly unknown[]) => Effect.Effect<void>;

export function unobserved(_published: unknown): Effect.Effect<void> {
	return Effect.void;
}

export const ChangeObserver = Context.Reference<Observer>("@shivaedev/sql/ChangeObserver", { defaultValue: () => unobserved });
export const BeforeCommit = Context.Reference<CommitHook<unknown, SqlError, Services>>("@shivaedev/sql/BeforeCommit", {
	defaultValue: () => () => Effect.void,
});
export const CommittedSink = Context.Reference<Publish<unknown, Services> | undefined>("@shivaedev/sql/CommittedSink", {
	defaultValue: () => undefined,
});

function observe(changes: readonly Invalidation[]) {
	return Effect.flatMap(ChangeObserver, (observer) => observer(keysOf(changes)));
}

function invalidate(keys: readonly unknown[]) {
	return Reactivity.Reactivity.use((reactivity) => Effect.sync(() => reactivity.invalidateUnsafe(keys)));
}

const committed = Effect.fnUntraced(function* (changes: readonly Invalidation[]) {
	const sink = yield* CommittedSink;
	if (sink === undefined) {
		return yield* invalidate(keysOf(changes));
	}
	const shared = keysOf(changes.filter((change) => change.publication === "shared"));
	const sharedKeys = new Set(shared);
	const local = keysOf(changes.filter((change) => change.publication === "local" && !sharedKeys.has(change.key)));
	if (local.length > 0) {
		yield* invalidate(local);
	}
	if (shared.length > 0) {
		yield* sink(shared);
	}
});

function announceShared(changes: readonly Invalidation[]) {
	const shared = keysOf(changes.filter((change) => change.publication === "shared"));
	return shared.length === 0 ? Effect.void : Effect.flatMap(BeforeCommit, (hook) => hook(shared));
}

const invalidations = makeChannel<Invalidation, Services, SqlError>({
	beforeCommit: announceShared,
	key: (change) => (change.publication === "shared" ? change.key : change),
	name: "@shivaedev/sql/transact",
	owner: Effect.map(SqlClient.SqlClient, (sql) => sql.transactionService),
	// Without a transaction the write is already stored, so its readers here still hear of it when the other processes cannot.
	publish: (changes) =>
		observe(changes).pipe(
			Effect.andThen(announceShared(changes)),
			Effect.andThen(committed(changes)),
			Effect.tapCause(() => invalidate(keysOf(changes))),
		),
	publishCommitted: (changes) => Effect.andThen(observe(changes), committed(changes)),
	unowned: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const native = yield* Effect.serviceOption(sql.transactionService);
		if (native._tag === "Some") {
			return yield* Effect.die(
				new Error("transact cannot announce changes after a transaction it does not own; begin the outer transaction with transact"),
			);
		}
	}),
});

export const announceNames = Effect.fn("Sql.announceNames")(function* (names: readonly unknown[], options?: AnnouncementOptions) {
	yield* invalidations.record(names.map((key) => ({ key, publication: options?.publication ?? "shared" })));
});

export function invalidateOnCommit(keys: readonly Key[], options?: AnnouncementOptions) {
	return announceNames(invalidationKeys(keys), options);
}

export interface TransactOptions<TError> {
	readonly onSqlError: (error: SqlError) => TError;
}

type Transacted<A, E, R> = Effect.Effect<A, E, R | SqlClient.SqlClient | Reactivity.Reactivity>;

export const transact: {
	(): <A, E, R>(effect: Effect.Effect<A, E, R>) => Transacted<A, E | SqlError, R>;
	<TError>(options: TransactOptions<TError>): <A, E, R>(effect: Effect.Effect<A, E, R>) => Transacted<A, Exclude<E, SqlError> | TError, R>;
	<A, E, R>(effect: Effect.Effect<A, E, R>): Transacted<A, E | SqlError, R>;
	<A, E, R, TError>(effect: Effect.Effect<A, E, R>, options: TransactOptions<TError>): Transacted<A, Exclude<E, SqlError> | TError, R>;
} = dual(
	(args) => Effect.isEffect(args[0]),
	Effect.fn("Sql.transact")(function* <A, E, R, TError>(effect: Effect.Effect<A, E, R>, options?: TransactOptions<TError>) {
		const sql = yield* SqlClient.SqlClient;
		const native = yield* Effect.serviceOption(sql.transactionService);
		const once = invalidations.within((body, boundary) =>
			native._tag === "Some"
				? sql.withTransaction(body)
				: boundary.restore(sql.withTransaction(Effect.tap(body, () => sql.afterCommit(boundary.committed)))),
		)(effect);
		// A nested part would meet the same clash again, because only a new transaction is sure to see what the others saved.
		const transacted = native._tag === "Some" ? once : Effect.catchCauseIf(once, changedUnderneath, () => once);
		if (options === undefined) {
			return yield* transacted;
		}
		return yield* Effect.catchIf(transacted, isSqlError, (error) => Effect.fail(options.onSqlError(error)));
	}),
);
