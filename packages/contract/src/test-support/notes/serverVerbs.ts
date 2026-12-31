import { Cause, Effect, Queue } from "effect";
import { SqlClient } from "effect/sql";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { LIVE_SYNC } from "#liveSyncRpc.ts";
import type { Faults, Gate } from "#test/notes/Backstage.ts";
import { board } from "#test/notes/Board.ts";
import { hostOf, startWithoutPolicies } from "#test/notes/host.ts";
import { passesUntil } from "#test/notes/passes.ts";
import { sentence } from "#test/notes/screen.ts";
import type { NotesApp } from "#test/notes/story.ts";

export function serverVerbs(app: NotesApp) {
	const { backstage, reports, spans } = app;
	return {
		allows: (reader: string, owner: string) => Effect.sync(() => backstage.guests.set(owner, new Set([reader]))),
		catchUpsAsked: () => Effect.map(spans.names(), (names) => names.filter((name) => name === LIVE_SYNC).length),
		// Somebody with a database console tells the app nothing.
		changesByHand: (id: number, text: string) => SqlClient.SqlClient.use((sql) => sql`update notes set text = ${text} where id = ${id}`),
		fails: (faults: Faults) =>
			Effect.sync(() => {
				backstage.faults = faults;
			}),
		forbids: (reader: string, owner: string) => Effect.sync(() => backstage.guests.get(owner)?.delete(reader)),
		hasReported: (word: string) =>
			Effect.sync(() =>
				[...reports, ...hostOf(app).logs.map(({ cause, message }) => `${JSON.stringify(message)} ${Cause.pretty(cause)}`)].some((line) =>
					line.includes(word),
				),
			),
		hearsDatabaseNewsAgain: <A, E, R>(arrival: Effect.Effect<A, E, R>) => passesUntil(app, arrival),
		holds: (gate: Gate) => backstage.gates[gate].close,
		keepsNotes: () =>
			Effect.map(
				SqlClient.SqlClient.use((sql) => sql`select text from notes order by id`),
				(rows) => rows.map(({ text }) => text),
			),
		letsGo: (gate: Gate) => backstage.gates[gate].open,
		losesDatabaseNews: () =>
			SqlClient.SqlClient.use(
				(sql) => sql`select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and query ilike 'listen%'`,
			).pipe(Effect.andThen(hostOf(app).untilLogged(({ message }) => String(message).includes("listener lost"), { name: "the lost listener" }))),
		// The host is already up, so its check at the start has passed.
		losesPolicyOfBoard: () =>
			Effect.acquireRelease(
				Effect.sync(() => {
					const declared = board.readPolicy;
					Reflect.set(board, "readPolicy", undefined);
					return declared;
				}),
				(declared) => Effect.sync(() => Reflect.set(board, "readPolicy", declared)),
			),
		operationSpans: () => Effect.map(spans.names(), (names) => names.filter((name) => /^(?:Notes|Trips|Cabin)\.[a-z]+$/u.test(name))),
		recovers: () =>
			Effect.sync(() => {
				backstage.faults = {};
			}),
		rosterAsked: () => Effect.sync(() => [...backstage.asked]),
		startsWithoutPolicies: () => answered(Effect.as(startWithoutPolicies, "started"), sentence),
		untilHeld: () => Queue.take(backstage.waiting),
		warned: () =>
			Effect.sync(() =>
				hostOf(app)
					.logs.filter(({ level }) => level === "Warn")
					.map(({ message }) => String(message)),
			),
		wasRead: () => Effect.sync(() => [...backstage.read]),
	};
}
