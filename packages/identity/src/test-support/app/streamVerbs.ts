import { Context, type Duration, Effect, Fiber, Queue, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import { sweepExpiredSessions } from "#server/better-auth/sweepExpiredSessions.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { type AppRole, Roles } from "#test/app/roles.ts";
import { recordPublished } from "#test/recordPublished.ts";

const RECHECK = "30 seconds";

type Client = Effect.Success<ReturnType<typeof client>>;

const STREAMS = {
	accounts: (rpc: Client) => rpc("linked.$changes", { queries: [{ payload: undefined, query: "accounts" }] }),
	greeting: (rpc: Client) => rpc("public.$changes", { queries: [{ payload: undefined, query: "greeting" }] }),
	identity: (rpc: Client) => rpc("ids.$changes", { queries: [{ payload: undefined, query: "whoami" }] }),
	note: (rpc: Client) => rpc("members.$changes", { queries: [{ payload: undefined, query: "note" }] }),
};

interface OpenStream {
	readonly ending: Effect.Effect<unknown>;
	readonly updates: Queue.Queue<string>;
}

export function everyStream(words: string) {
	return {
		"a stream over HTTP": words,
		"accounts over socket": words,
		"greeting over socket": words,
		"identity over socket": words,
		"note over socket": words,
	};
}

export function streamVerbs(host: Host, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	const streams = new Map<string, OpenStream>();
	// Each socket and each stream over HTTP checks its session on a timer of its own; the shell's socket is the first of them.
	let checks = 0;
	function stream(name: string) {
		const found = streams.get(name);
		return found === undefined ? Effect.die(`No stream named ${name} is open`) : Effect.succeed(found);
	}
	function delivered({ ending, updates }: OpenStream) {
		return Effect.raceFirst(
			Queue.take(updates),
			Effect.flatMap(ending, (answer) => Effect.die(`The stream ended: ${String(answer)}`)),
		);
	}
	const endings = Effect.suspend(() => Effect.all(Object.fromEntries([...streams].map(([name, { ending }]) => [name, ending]))));
	const opens = Effect.fnUntraced(function* <E>(label: string, updates: Stream.Stream<string, E>) {
		const received = yield* Queue.unbounded<string>();
		const following = yield* updates.pipe(
			Stream.runForEach((update) => Queue.offer(received, update)),
			answered,
			Effect.forkScoped,
		);
		const opened = { ending: Fiber.join(following), updates: received };
		streams.set(label, opened);
		yield* delivered(opened);
		tell(`${label} is open and has delivered`);
	});
	function follow(name: keyof typeof STREAMS, rpc: Client) {
		const updates: Stream.Stream<{ _tag: string; value?: unknown }, unknown> = STREAMS[name](rpc);
		return opens(
			`${name} over socket`,
			Stream.map(updates, (update) => (update._tag === "Result" ? named(String(update.value)) : update._tag)),
		);
	}
	// A connection starts its next wait only once its last check is done, so time moves when every one of them waits again.
	function passes(duration: Duration.Input) {
		return Effect.forEach(Array.from({ length: Math.max(checks, 1) }), () => untilTimer(RECHECK)).pipe(Effect.andThen(TestClock.adjust(duration)));
	}
	function socket(caller: Caller) {
		checks += 1;
		tell(`${words(caller)} opens a socket`);
		return client(host, headersOf(caller), "socket");
	}
	return {
		announceChange: () => {
			tell("the app announces a change to everyone who follows it");
			return host.announce;
		},
		becomes: (name: string, role: AppRole) => {
			tell(`an operator's script makes ${name} ${role}`);
			return assignRole({ options: host.base, roles: Roles }, account(name).user.id, role).pipe(
				Effect.map((changed) => (changed ? "assigned" : "unchanged")),
				answered,
				Effect.updateContext((services: Context.Context<SqlClient.SqlClient>) => Context.omit(Reactivity.Reactivity)(services)),
			);
		},
		expireStoredSessions: (name?: string) => {
			tell(`${name === undefined ? "every" : `${name}'s`} stored session expires`);
			return Effect.flatMap(authTestDatabase, (storage) => storage.expireSessions(name === undefined ? undefined : account(name).user.id));
		},
		followsDeskOf: (caller: Caller, name: string) =>
			Effect.gen(function* () {
				const rpc = yield* client(host, headersOf(caller));
				yield* opens(`${name}'s desk`, rpc("desk.follow", undefined, { headers: withSubject(undefined, account(name).user.id) }));
				checks += 1;
			}),
		followsEverything: (caller: Caller) =>
			Effect.gen(function* () {
				const rpc = yield* socket(caller);
				yield* Effect.forEach(["accounts", "greeting", "identity", "note"] as const, (name) => follow(name, rpc));
				yield* opens("a stream over HTTP", (yield* client(host, headersOf(caller)))("members.follow", undefined));
				checks += 1;
			}),
		followsGreeting: (caller: Caller) => Effect.flatMap(socket(caller), (rpc) => follow("greeting", rpc)),
		followsNote: (caller: Caller) => Effect.flatMap(socket(caller), (rpc) => follow("note", rpc)),
		followsNotes: (caller: Caller) =>
			Effect.gen(function* () {
				yield* opens(`the notes of ${words(caller)}`, (yield* client(host, headersOf(caller)))("notes.follow", undefined));
				checks += 1;
			}),
		nextUpdate: (name: keyof typeof STREAMS) => Effect.flatMap(stream(`${name} over socket`), delivered),
		openConnections: () => Effect.sync(() => checks),
		recheckPasses: () => {
			tell("thirty seconds pass, and the host checks every open session again");
			return passes(RECHECK);
		},
		sessionStorageFails: () =>
			Effect.sync(() => {
				tell("the session storage stops answering");
				host.lookups.storage = "down";
			}),
		storedSessions: (name: string) =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (storage) => storage.sessionsFor(account(name).user.id)),
				(sessions) => sessions.map(({ expired }) => (expired ? "expired" : "valid")),
			),
		streamEndings: () => endings,
		sweeps: () =>
			Effect.gen(function* () {
				tell("the worker sweeps expired sessions");
				const announced: unknown[] = [];
				const removed = yield* Effect.provideService(sweepExpiredSessions, ChangeObserver, recordPublished(announced));
				return { announced, removed };
			}),
		timePasses: (duration: Duration.Input) => {
			tell(`${String(duration)} pass`);
			return passes(duration);
		},
	};
}
