import { Context, type Duration, Effect, Fiber, Queue, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import { sweepExpiredSessions } from "#server/better-auth/sweepExpiredSessions.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { type AppRole, Roles } from "#test/app/roles.ts";
import { recordPublished } from "#test/recordPublished.ts";

type Client = Effect.Success<ReturnType<typeof client>>;

const STREAMS = {
	accounts: (rpc: Client) => rpc("linked.$changes", { queries: [{ payload: undefined, query: "accounts" }] }),
	desk: (rpc: Client) => rpc("desk.$changes", { queries: [{ payload: undefined, query: "read" }] }),
	greeting: (rpc: Client) => rpc("public.$changes", { queries: [{ payload: undefined, query: "greeting" }] }),
	identity: (rpc: Client) => rpc("ids.$changes", { queries: [{ payload: undefined, query: "whoami" }] }),
	note: (rpc: Client) => rpc("members.$changes", { queries: [{ payload: undefined, query: "note" }] }),
	notes: (rpc: Client) => rpc("notes.$changes", { queries: [{ payload: undefined, query: "read" }] }),
	repositories: (rpc: Client) => rpc("linked.$changes", { queries: [{ payload: undefined, query: "repositories" }] }),
};
const EVERY_STREAM = ["accounts", "desk", "greeting", "identity", "note", "notes"] as const;

interface OpenStream {
	readonly ending: Effect.Effect<unknown>;
	readonly updates: Queue.Queue<string>;
}

export function everyStream(words: string) {
	return Object.fromEntries(EVERY_STREAM.map((name) => [name, words]));
}

export function streamVerbs(host: Host, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	const streams = new Map<string, OpenStream>();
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
	function shown(label: string, updates: Stream.Stream<{ _tag: string; value?: unknown }, unknown>) {
		return opens(
			label,
			Stream.map(updates, (update) => (update._tag === "Result" ? named(String(update.value)) : update._tag)),
		);
	}
	function follow(caller: Caller, names: readonly (keyof typeof STREAMS)[]) {
		tell(`${words(caller)} opens a socket`);
		return Effect.flatMap(client(host, headersOf(caller), "socket"), (rpc) => Effect.forEach(names, (name) => shown(name, STREAMS[name](rpc))));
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
		disconnectsGitHub: (name: string) => {
			tell(`${name} disconnects GitHub`);
			return Effect.flatMap(authTestDatabase, (storage) => storage.unlinkAccounts(account(name).user.id));
		},
		expireStoredSessions: (name?: string) => {
			tell(`${name === undefined ? "every" : `${name}'s`} stored session expires`);
			return Effect.flatMap(authTestDatabase, (storage) => storage.expireSessions(name === undefined ? undefined : account(name).user.id));
		},
		// The first answer of a list that keeps itself up to date, or why the caller may not have it.
		followedIdentity: (caller: Caller) => {
			tell(`${words(caller)} follows a query that says nothing about guests`);
			return Effect.scoped(Effect.flatMap(client(host, headersOf(caller), "socket"), (rpc) => answered(Stream.runHead(STREAMS.identity(rpc))))).pipe(
				Effect.map((answer) => (typeof answer === "string" ? answer : "answered")),
			);
		},
		followsDeskOf: (caller: Caller, name: string) =>
			Effect.flatMap(client(host, headersOf(caller), "socket"), (rpc) =>
				shown(
					`${name}'s desk`,
					rpc("desk.$changes", { queries: [{ payload: undefined, query: "read" }] }, { headers: withSubject(undefined, account(name).user.id) }),
				),
			),
		followsEverything: (caller: Caller) => follow(caller, EVERY_STREAM),
		followsGreeting: (caller: Caller) => follow(caller, ["greeting"]),
		followsNote: (caller: Caller) => follow(caller, ["note"]),
		followsNotes: (caller: Caller) => follow(caller, ["notes"]),
		followsRepositories: (caller: Caller) => follow(caller, ["repositories"]),
		followsVaultAs: (name: string) =>
			Effect.flatMap(client(host, headersOf({ cookie: name }), "socket"), (rpc) =>
				shown(`${name}'s view of the vault`, rpc("vault.$changes", { queries: [{ payload: undefined, query: "read" }] })),
			),
		nextUpdate: (name: keyof typeof STREAMS) => Effect.flatMap(stream(name), delivered),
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
				const removed = yield* Effect.provideService(sweepExpiredSessions(host.declaration), ChangeObserver, recordPublished(announced));
				return { announced, removed };
			}),
		timePasses: (duration: Duration.Input) => {
			tell(`${String(duration)} pass`);
			return TestClock.adjust(duration);
		},
	};
}
