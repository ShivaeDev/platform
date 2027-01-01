import { Deferred, Effect, Fiber, Option, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { type Key, readKeys } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { ChangeObserver, transact } from "@shivaedev/sql/transact.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { inHost } from "#test/app/accountDataVerbs.ts";
import { type Callers, stored } from "#test/app/callers.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { recordPublished } from "#test/recordPublished.ts";
import { roleKeys, type UserCursor, userKeys } from "#users.ts";

const NOBODY = "00000000-0000-4000-8000-000000000000";

interface Row {
	readonly name: string;
	readonly role: string;
	readonly username?: string;
}

function rowWords({ name, role, username }: Row) {
	return `${name} is ${role}${username === undefined ? "" : ` and goes by ${username}`}`;
}

const lockWaiter = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const waiting = sql`select 1 from pg_locks where locktype = 'advisory' and not granted
		and database = (select oid from pg_database where datname = current_database())`;
	yield* observeUntil(waiting, (rows) => rows.length > 0, "another role change to wait", { clock: "test" });
});

function inTransaction<A, E, R>(change: Effect.Effect<A, E, R>) {
	return transact({ onSqlError: () => new AuthUnavailable({ message: "Could not assign the role" }) })(change);
}

export function directoryVerbs({ host, idOf: userId, named }: Callers) {
	const { directory } = host;
	const everyone = Effect.map(directory.list({ limit: 100 }), ({ users }) => users.map(rowWords).toSorted());
	const assign = Effect.fnUntraced(function* (person: string, role: string) {
		return (yield* directory.assignRole(person, role)) ? "assigned" : "unchanged";
	});
	function idOf(name: string) {
		return name === "nobody" ? NOBODY : userId(name);
	}
	const namesOf = Effect.fnUntraced(function* (...names: string[]) {
		const found = yield* directory.names(names.map(idOf));
		return names.map((name) => found.get(idOf(name)) ?? "nobody by that id");
	});
	return {
		addressesOf: Effect.fnUntraced(function* (...names: string[]) {
			const found = yield* directory.addresses(names.map(idOf));
			return names.map((name) => found.get(idOf(name)) ?? "no address");
		}),
		assigns: (name: string, role: string) => answered(assign(idOf(name), role)),
		// The app's own transaction, which keeps the change only when its other work succeeds.
		assignsInTransaction: Effect.fnUntraced(function* (name: string, role: string, ending: "commits" | "rolls back") {
			const announced: unknown[] = [];
			const answer = yield* assign(idOf(name), role).pipe(
				Effect.tap(() => (ending === "commits" ? Effect.void : Effect.fail("the app's other work failed"))),
				inTransaction,
				Effect.provideService(ChangeObserver, recordPublished(announced)),
				answered,
			);
			return { announced: announced.map((key) => named(String(key))), answer };
		}),
		assignsWhile: Effect.fnUntraced(function* <A, R>(name: string, role: string, other: Effect.Effect<A, never, R>) {
			const changed = yield* Deferred.make<void>();
			const later = yield* Effect.forkScoped(Effect.andThen(Deferred.await(changed), other));
			const answer = yield* assign(idOf(name), role).pipe(
				Effect.tap(() => Effect.andThen(Deferred.succeed(changed, undefined), Effect.raceFirst(lockWaiter, Fiber.await(later)))),
				inTransaction,
				answered,
			);
			return { other: yield* Fiber.join(later), [name]: answer };
		}),
		migrates: () => migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options: host.base }),
		namesOf,
		pagesThroughPeople: Effect.fnUntraced(function* (limit: number) {
			const pages: (readonly string[])[] = [];
			let cursor: typeof UserCursor.Type | undefined;
			do {
				const { next, users } = yield* directory.list(cursor === undefined ? { limit } : { cursor, limit });
				pages.push(users.map(({ name }) => name));
				cursor = Option.getOrUndefined(next);
			} while (cursor !== undefined);
			return pages;
		}),
		people: () => answered(everyone),
		removes: (name: string) => {
			const deletion = directory.deleteUser(idOf(name)).pipe(Effect.provideService(AccountDeletion, host.deletion));
			return inHost(host, answered(Effect.as(deletion, "deleted")));
		},
		roleColumn: () => stored(({ roleColumn }) => roleColumn),
		roleOf: (name: string) => answered(directory.role(idOf(name))),
		watchesNames: Effect.fnUntraced(function* (...names: string[]) {
			const keys: Key[] = [];
			yield* Effect.provideService(namesOf(...names), ReadRecorder, (found) => Effect.sync(() => void keys.push(...found)));
			const reactivity = yield* Reactivity.Reactivity;
			const shown = yield* reactivity.query(readKeys(keys), namesOf(...names));
			return Effect.map(Stream.runHead(Stream.fromQueue(shown)), Option.getOrUndefined);
		}),
		// What a page shows that someone left open, one value for each time it is drawn.
		watchesPeople: Effect.fnUntraced(function* (name: string) {
			const reactivity = yield* Reactivity.Reactivity;
			const list = yield* reactivity.query(readKeys([userKeys.list]), everyone);
			const role = yield* reactivity.query(readKeys([roleKeys.item(idOf(name))]), directory.role(idOf(name)));
			const next = Effect.all({ people: Stream.runHead(Stream.fromQueue(list)), role: Stream.runHead(Stream.fromQueue(role)) });
			return Effect.map(next, ({ people, role: current }) => ({ people: Option.getOrUndefined(people), role: Option.getOrUndefined(current) }));
		}),
	};
}
