import { Cause, Deferred, Effect, Exit, Fiber, Schema, Scope } from "effect";
import { Migrator, SqlClient, SqlError } from "effect/sql";
import { vi } from "vitest";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { HeldMoment } from "#test/better-auth/heldDatabase.ts";
import { type AuthCall, sqlInterruptHost } from "#test/better-auth/sqlInterruptHost.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { testDatabase } from "#test/postgres.ts";

const postgres = makePostgresTestLayer({
	maxConnections: 4,
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});

const isServerError = Schema.is(Schema.Tuple([Schema.String.check(Schema.isIncluding("INTERNAL_SERVER_ERROR")), SqlError.SqlError]));

function callOutcome(exit: Exit.Exit<string, unknown>) {
	if (Exit.isSuccess(exit)) {
		return exit.value;
	}
	if (Cause.hasInterruptsOnly(exit.cause)) {
		return "cancelled";
	}
	const failure = Cause.squash(exit.cause);
	return Schema.is(AuthUnavailable)(failure) ? "auth unavailable" : String(failure);
}

export const authSql = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	*create() {
		const sql = yield* SqlClient.SqlClient;
		const consoleOutput = yield* Effect.acquireRelease(
			Effect.sync(() => (["debug", "error", "info", "log", "warn"] as const).map((method) => vi.spyOn(console, method))),
			(spies) =>
				Effect.sync(() => {
					for (const spy of spies) {
						spy.mockRestore();
					}
				}),
		);
		const hostScope = yield* Scope.fork(yield* Scope.Scope);
		return {
			consoleOutput,
			headers: new Headers(),
			host: yield* sqlInterruptHost.pipe(Scope.provide(hostScope)),
			hostScope,
			pending: new Map<string, Fiber.Fiber<string, unknown>>(),
			sql,
		};
	},
	layer: postgres,
	name: "auth SQL interruption",
	runIf: testDatabase,
	stages: ["session", "lock"],
	verbs: (engine, story) => {
		function pendingCall(caller: string) {
			const pending = engine.pending.get(caller);
			if (pending === undefined) {
				throw new Error(`${caller} has no pending call`);
			}
			return pending;
		}
		const waiting = engine.sql<{ waiting: string }>`select wait_event_type as waiting from pg_stat_activity
			where datname = current_database() and state = 'active' and wait_event_type = 'Lock'`;
		return {
			betterAuthAnswers: (caller = "alice") => engine.host.answers(caller),
			breakConnection: () => {
				story.tell("PostgreSQL ends the connection of the waiting auth query");
				return Effect.asVoid(engine.sql`select pg_terminate_backend(pid) from pg_stat_activity
					where datname = current_database() and state = 'active' and wait_event_type = 'Lock'`);
			},
			call: (kind: AuthCall) => {
				story.tell(`alice completes a ${kind}`);
				return engine.host.call(kind, engine.headers, "alice");
			},
			callHeld: () => {
				story.tell("the auth call reaches the held moment");
				return engine.host.held.reached;
			},
			callOutcome: (caller = "alice") => Effect.map(Fiber.await(pendingCall(caller)), callOutcome),
			consoleOutput: () => Effect.sync(() => engine.consoleOutput.flatMap((spy) => spy.mock.calls)),
			interrupt: (caller = "alice") => {
				story.tell(`${caller} interrupts the pending auth call`);
				return Fiber.interrupt(pendingCall(caller)).pipe(Effect.asVoid);
			},
			loggedServerErrors: () =>
				Effect.sync(() =>
					engine.consoleOutput
						.flatMap((spy): unknown[] => spy.mock.calls)
						.filter((call) => isServerError(call))
						.map(([, { reason }]) => String(reason.cause)),
				),
			pendingQueries: (count: number) => {
				story.tell(`PostgreSQL settles at ${count} auth queries waiting on the table lock`);
				return observeUntil(waiting, (rows) => rows.length === count, `${count} pending auth queries`, { clock: "test" }).pipe(
					Effect.map((rows) => rows.map((row) => row.waiting)),
				);
			},
			resumeCall: () => {
				story.tell("the held auth call continues");
				return engine.host.held.resume;
			},
			settled: (caller?: string) => {
				story.tell(caller === undefined ? "Better Auth settles every auth call" : `Better Auth settles the auth call of ${caller}`);
				return engine.host.settled(caller);
			},
			shutDown: () => {
				story.tell("the host shuts down and releases its auth connections");
				return Scope.close(engine.hostScope, Exit.void);
			},
			startCall: (kind: AuthCall, caller = "alice") =>
				Effect.gen(function* () {
					story.tell(`${caller} starts a ${kind}`);
					engine.pending.set(caller, yield* engine.host.call(kind, engine.headers, caller).pipe(Effect.forkScoped));
				}),
		};
	},
});

export const aliceSignedIn = authSql.trait("session", "alice holds a minted session and linked GitHub account", function* (engine) {
	engine.headers = (yield* engine.host.mint()).headers;
});

export function lockedAuthTable(kind: AuthCall, table = kind === "provider-account lookup" ? "account" : "session") {
	return authSql.trait("lock", `another transaction locks the ${table} table`, function* (engine) {
		const ready = yield* Deferred.make<void>();
		yield* engine.sql
			.withTransaction(
				Effect.gen(function* () {
					yield* engine.sql`lock table ${engine.sql(table)} in access exclusive mode`;
					yield* Deferred.succeed(ready, undefined);
					yield* Effect.never;
				}),
			)
			.pipe(Effect.forkScoped);
		yield* Deferred.await(ready);
	});
}

export function callHeldAt(moment: HeldMoment) {
	return authSql.trait("lock", `the database holds an auth call ${moment}`, ({ host }) => host.held.holdAt(moment));
}
