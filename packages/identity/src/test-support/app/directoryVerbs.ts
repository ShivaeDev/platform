import { Deferred, Effect, Fiber, Option, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { ChangeObserver, transact } from "@shivaedev/sql/transact.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { inHost } from "#test/app/accountDataVerbs.ts";
import type { Callers } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import type { Host } from "#test/app/host.ts";
import { recordPublished } from "#test/recordPublished.ts";
import { roleKeys, userKeys } from "#users.ts";

export const NOBODY = "00000000-0000-4000-8000-000000000000";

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

export function directoryVerbs(host: Host, { account, named }: Callers, tell: (line: string) => void) {
	const { directory } = host;
	const everyone = Effect.map(directory.list({ limit: 100 }), ({ users }) => users.map(rowWords).toSorted());
	const assign = Effect.fnUntraced(function* (userId: string, role: string) {
		return (yield* directory.assignRole(userId, role)) ? "assigned" : "unchanged";
	});
	function idOf(name: string) {
		return name === "nobody" ? NOBODY : account(name).user.id;
	}
	return {
		assigns: (name: string, role: string) => {
			tell(`${name} is made ${role} in the people list`);
			return answered(assign(idOf(name), role));
		},
		// The app's own transaction, which keeps the change only when its other work succeeds.
		assignsInTransaction: Effect.fnUntraced(function* (name: string, role: string, ending: "commits" | "rolls back") {
			tell(`the app makes ${name} ${role} in a transaction that ${ending}`);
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
			tell(`${name} is made ${role}, and another change begins before that is committed`);
			const changed = yield* Deferred.make<void>();
			const later = yield* Effect.forkScoped(Effect.andThen(Deferred.await(changed), other));
			const answer = yield* assign(idOf(name), role).pipe(
				Effect.tap(() => Effect.andThen(Deferred.succeed(changed, undefined), Effect.raceFirst(lockWaiter, Fiber.await(later)))),
				inTransaction,
				answered,
			);
			return { other: yield* Fiber.join(later), [name]: answer };
		}),
		migrates: () => {
			tell("the app migrates its auth tables with a default role");
			return migrateBetterAuth({ defaultRole: DEFAULT_ROLE, options: host.base });
		},
		namesOf: Effect.fnUntraced(function* (...names: string[]) {
			return (yield* directory.names(names.map(idOf))).map(({ name }) => name).toSorted();
		}),
		pagesThroughPeople: Effect.fnUntraced(function* (limit: number) {
			tell(`someone pages through the people list by ${limit}`);
			const pages: (readonly string[])[] = [];
			let cursor: string | undefined;
			do {
				const { next, users } = yield* directory.list(cursor === undefined ? { limit } : { cursor, limit });
				pages.push(users.map(({ name }) => name));
				cursor = Option.getOrUndefined(next);
			} while (cursor !== undefined);
			return pages;
		}),
		people: () => answered(everyone),
		profileReads: () => Effect.sync(() => host.lookups.profiles.map((ids) => ids.map(named))),
		profilesOf: Effect.fnUntraced(function* (...names: string[]) {
			tell(`the app looks up the profiles of ${names.join(", ") || "nobody"}`);
			const profiles = yield* host.profilesOf(names.map(idOf));
			return profiles.map((profile) => ({ ...profile, id: named(profile.id) }));
		}),
		removes: (name: string) => {
			tell(`${name} is deleted from the people list`);
			const deletion = directory.deleteUser(idOf(name)).pipe(Effect.provideService(AccountDeletion, host.deletion));
			return inHost(host, answered(Effect.as(deletion, "deleted")));
		},
		renames: (name: string, to: string, image: string) => {
			tell(`${name} changes the name to ${to} and the image to ${image}`);
			return authRequest(host, "update-user", { cookie: account(name).cookie, origin: host.baseUrl }, { image, name: to });
		},
		roleColumn: () => Effect.flatMap(authTestDatabase, (storage) => storage.roleColumn),
		roleOf: (name: string) => answered(directory.role(idOf(name))),
		// What a page shows that someone left open, one value for each time it is drawn.
		watchesPeople: Effect.fnUntraced(function* (name: string) {
			tell(`a page stays open with the people list and ${name}'s role`);
			const reactivity = yield* Reactivity.Reactivity;
			const list = yield* reactivity.query(readKeys([userKeys.list]), everyone);
			const role = yield* reactivity.query(readKeys([roleKeys.item(idOf(name))]), directory.role(idOf(name)));
			const next = Effect.all({ people: Stream.runHead(Stream.fromQueue(list)), role: Stream.runHead(Stream.fromQueue(role)) });
			return Effect.map(next, ({ people, role: current }) => ({ people: Option.getOrUndefined(people), role: Option.getOrUndefined(current) }));
		}),
	};
}
