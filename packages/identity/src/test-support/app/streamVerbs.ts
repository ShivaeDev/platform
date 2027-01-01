import { Context, type Duration, Effect, Fiber, Queue, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import { sweepExpiredSessions } from "#server/better-auth/sweepExpiredSessions.ts";
import { type Caller, type Callers, stored } from "#test/app/callers.ts";
import type { client } from "#test/app/clients.ts";
import { type AppRole, Roles } from "#test/app/roles.ts";
import { recordPublished } from "#test/recordPublished.ts";

type Client = Effect.Success<ReturnType<typeof client>>;

const STREAMS = {
	accounts: (ask: Client) => ask("linked.$changes", { queries: [{ payload: undefined, query: "accounts" }] }),
	dayOfAccount: (ask: Client) =>
		ask("identity.accountPreferences.$changes", { queries: [{ payload: undefined, query: "get" }] }).pipe(
			Stream.map((update) => (update._tag === "Result" ? { ...update, value: update.value.today } : update)),
		),
	dayOfEntry: (ask: Client) => ask("members.$changes", { queries: [{ payload: undefined, query: "dayOfEntry" }] }),
	dayOfNow: (ask: Client) => ask("members.$changes", { queries: [{ payload: undefined, query: "dayOfNow" }] }),
	desk: (ask: Client) => ask("desk.$changes", { queries: [{ payload: undefined, query: "read" }] }),
	greeting: (ask: Client) => ask("public.$changes", { queries: [{ payload: undefined, query: "greeting" }] }),
	note: (ask: Client) => ask("members.$changes", { queries: [{ payload: undefined, query: "note" }] }),
	notes: (ask: Client) => ask("notes.$changes", { queries: [{ payload: undefined, query: "read" }] }),
	officeHours: (ask: Client) => ask("members.$changes", { queries: [{ payload: undefined, query: "officeHours" }] }),
	preferences: (ask: Client) =>
		ask("identity.accountPreferences.$changes", { queries: [{ payload: undefined, query: "get" }] }).pipe(
			Stream.map((update) => (update._tag === "Result" ? { ...update, value: update.value.timezone } : update)),
		),
	repositories: (ask: Client) => ask("linked.$changes", { queries: [{ payload: undefined, query: "repositories" }] }),
	today: (ask: Client) => ask("members.$changes", { queries: [{ payload: undefined, query: "today" }] }),
	vault: (ask: Client) => ask("vault.$changes", { queries: [{ payload: undefined, query: "read" }] }),
};
type StreamName = keyof typeof STREAMS;
const EVERY_STREAM = ["accounts", "desk", "greeting", "note", "notes"] as const;

interface OpenStream {
	readonly ending: Effect.Effect<unknown>;
	readonly updates: Queue.Queue<string>;
}

export function everyStream(words: string) {
	return Object.fromEntries(EVERY_STREAM.map((name) => [name, words]));
}

function delivered({ ending, updates }: OpenStream, name: string) {
	return Effect.raceFirst(
		until(Stream.fromEffect(Queue.take(updates)), () => true, { name }),
		Effect.flatMap(ending, (answer) => Effect.die(`The stream ended: ${String(answer)}`)),
	);
}

export function streamVerbs({ host, idOf, named, rpc }: Callers) {
	const streams = new Map<string, OpenStream>();
	// A stream is open once it has delivered.
	const opens = Effect.fnUntraced(function* (label: string, updates: Stream.Stream<{ _tag: string; value?: unknown }, unknown>) {
		const received = yield* Queue.unbounded<string>();
		const following = yield* updates.pipe(
			Stream.runForEach((update) => Queue.offer(received, update._tag === "Result" ? named(String(update.value)) : update._tag)),
			answered,
			Effect.forkScoped,
		);
		const opened = { ending: Fiber.join(following), updates: received };
		streams.set(label, opened);
		yield* delivered(opened, `the first answer of ${label}`);
	});
	function openStream(name: string) {
		return Effect.suspend(() => {
			const stream = streams.get(name);
			return stream === undefined ? Effect.die(`No stream named ${name} is open`) : Effect.succeed(stream);
		});
	}
	function follows(caller: Caller, name: StreamName, label: string = name) {
		return rpc(caller, (ask) => opens(label, STREAMS[name](ask)), "socket");
	}
	return {
		announceChange: () => host.announce,
		// An operator's script gives the role.
		becomes: (name: string, role: AppRole) =>
			assignRole({ options: host.base, roles: Roles }, idOf(name), role).pipe(
				Effect.map((changed) => (changed ? "assigned" : "unchanged")),
				answered,
				Effect.updateContext((services: Context.Context<SqlClient.SqlClient>) => Context.omit(Reactivity.Reactivity)(services)),
			),
		disconnectsGitHub: (name: string) => stored((storage) => storage.unlinkAccounts(idOf(name))),
		expireStoredSessions: (name?: string) => stored((storage) => storage.expireSessions(name === undefined ? undefined : idOf(name))),
		follows,
		followsDeskOf: (caller: Caller, name: string) =>
			rpc(
				caller,
				(ask) =>
					opens(
						`${name}'s desk`,
						ask("desk.$changes", { queries: [{ payload: undefined, query: "read" }] }, { headers: withSubject(undefined, idOf(name)) }),
					),
				"socket",
			),
		followsEverything: (caller: Caller) => Effect.forEach(EVERY_STREAM, (name) => follows(caller, name), { discard: true }),
		nextUpdate: (name: string) => Effect.flatMap(openStream(name), (stream) => delivered(stream, `the next update of ${name}`)),
		sessionStorageFails: () => {
			host.lookups.storage = "down";
		},
		sessionsInEachLookup: () => host.lookups.openSessions,
		storedSessions: (name: string) =>
			Effect.map(
				stored((storage) => storage.sessionsFor(idOf(name))),
				(sessions) => sessions.map(({ expired }) => (expired ? "expired" : "valid")),
			),
		streamEnding: (name: string) => Effect.flatMap(openStream(name), ({ ending }) => ending),
		streamEndings: () => Effect.suspend(() => Effect.all(Object.fromEntries([...streams].map(([name, { ending }]) => [name, ending])))),
		sweeps: Effect.fnUntraced(function* () {
			const announced: unknown[] = [];
			const removed = yield* Effect.provideService(sweepExpiredSessions(host.declaration), ChangeObserver, recordPublished(announced));
			return { announced, removed };
		}),
		timePasses: (duration: Duration.Input) => TestClock.adjust(duration),
		updatesWaiting: (name: string) => Effect.flatMap(openStream(name), ({ updates }) => Queue.size(updates)),
	};
}
