import { Effect, Fiber } from "effect";
import { SqlClient } from "effect/sql";
import { vi } from "vitest";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { migratedApp, testDatabase } from "#test/app/database.ts";
import { type AuthCall, sqlInterruptHost } from "#test/better-auth/sqlInterruptHost.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";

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
		return {
			consoleOutput,
			headers: new Headers(),
			host: yield* sqlInterruptHost,
			pending: new Map<string, Fiber.Fiber<string, unknown>>(),
			sql,
		};
	},
	layer: migratedApp,
	name: "auth SQL interruption",
	runIf: testDatabase,
	stages: ["session", "lock"],
	verbs: (engine) => {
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
			consoleOutput: () => Effect.sync(() => engine.consoleOutput.flatMap((spy) => spy.mock.calls)),
			interrupt: (caller = "alice") => Fiber.interrupt(pendingCall(caller)).pipe(Effect.asVoid),
			pendingQueries: (count: number) =>
				observeUntil(waiting, (rows) => rows.length === count, `${count} pending auth queries`, { clock: "test" }).pipe(
					Effect.map((rows) => rows.map((row) => row.waiting)),
				),
			settled: (caller?: string) => engine.host.settled(caller),
			startCall: (kind: AuthCall, caller = "alice") =>
				Effect.gen(function* () {
					engine.pending.set(caller, yield* engine.host.call(kind, engine.headers, caller).pipe(Effect.forkScoped));
				}),
		};
	},
});

export const aliceSignedIn = authSql.trait("session", "alice holds a minted session", function* (engine) {
	engine.headers = (yield* engine.host.mint()).headers;
});

export const lockedSessions = authSql.trait("lock", "another transaction locks the session table", ({ sql }) =>
	heldLock(sql`lock table ${sql("session")} in access exclusive mode`),
);
