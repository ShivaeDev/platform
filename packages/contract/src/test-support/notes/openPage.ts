import { type Context, Effect, Latch, Layer, Option, type Scope, Stream, SubscriptionRef } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { type HintViewer, watchHints } from "@shivaedev/test-kits/contract/testing.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { type ConnectionStatus, clientActivity, isClientIdle, isClientSettled } from "#clientActivity.ts";
import { CommandSignal, type CommandState, untilReflected } from "#commandSignal.ts";
import { forSubject } from "#forSubject.ts";
import { makeClient } from "#makeClient.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { runningCommands } from "#runningCommands.ts";
import { screenSync } from "#screenSync.ts";
import { socketIdentity } from "#socketIdentity.ts";
import { commandSyncHeaders, streamSyncHeaders } from "#syncHeader.ts";
import { Journal } from "#test/journal/Journal.ts";
import { Board } from "#test/notes/Board.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Computer } from "#test/notes/openComputer.ts";
import { news, titles, tripWords, waitsFor } from "#test/notes/pageWords.ts";
import { passes, passesUntil } from "#test/notes/passes.ts";
import { openRegistry, screenOf, sentence } from "#test/notes/screen.ts";
import type { NotesApp } from "#test/notes/story.ts";
import { Cabin } from "#test/trips/Cabin.ts";
import { TripsClient } from "#test/trips/Client.ts";

export const FIRST_TICKET = 9_007_199_254_740_993n;

const questions = {
	"alice's notes": { payload: { owner: "alice" }, query: "of" },
	"bob's notes": { payload: { owner: "bob" }, query: "of" },
	"every note": { payload: undefined, query: "all" },
	"my notes": { payload: undefined, query: "mine" },
} as const;

interface Place {
	readonly day?: number;
	readonly list?: string;
}
interface Days {
	readonly first?: number;
	readonly last?: number;
}
function posted(url: string, person: string) {
	return RpcClient.layerProtocolHttp({
		transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeader("cookie", `person=${person}`)),
		url,
	}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
}

const SAYS_SO_AFTER = "300 millis";

export const openPage = Effect.fnUntraced(function* (app: NotesApp, computer: Computer, person: string, door: "post" | "socket" = "socket") {
	const registry = yield* openRegistry;
	const url = `${computer.url}/rpc`;
	const made = makeClient(
		{ board: Board, cabin: Cabin, journal: Journal, notes: Notes, trips: TripsClient },
		{
			...(door === "post" ? { protocol: posted(url, person) } : { webSocketConstructor: computer.webSocketConstructor }),
			runtime: computer.runtime,
			url,
		},
	);
	const { board, cabin, journal, notes, trips } = made.api;
	const activity = clientActivity(made);
	const screen = screenOf(registry, {
		"alice's journal": journal.entries.query(undefined, { subject: "alice" }),
		"alice's journal, through her binding": forSubject(journal, "alice").entries.query(),
		"alice's notes": notes.of.query({ owner: "alice" }),
		"bob's notes": notes.of.query({ owner: "bob" }),
		"erin's journal, through alice's binding": forSubject(journal, "alice").entries.query(undefined, { subject: "erin" }),
		"every note": notes.all.query(),
		"my journal": journal.entries.query(),
		"my lists": notes.lists.query(),
		"my notes": notes.mine.query(),
		"my trips": Atom.map(trips.mine.query(), AsyncResult.map(titles)),
		"note 1": notes.one.query({ id: 1 }),
		"the first trip": Atom.map(trips.one.query({ ticket: FIRST_TICKET }), AsyncResult.map(tripWords)),
		"the notes read by unmarked SQL": notes.unmarked.query(),
		"the offers": notes.offers.query(),
		"the trip by SQL": notes.shared.query({ list: "trip" }),
		"the wall": notes.wall.query(),
	});
	type View = Parameters<typeof screen.opens>[0];
	type Needs = Context.Service.Identifier<typeof made.Client> | Reactivity.Reactivity;

	// A page connects when it is first used, so the people whom a story never mentions cost it no connection.
	const connected = Effect.sync(() => {
		registry.mount(made.runtime);
	});
	function run<A, E>(effect: Effect.Effect<A, E, Needs>) {
		return Effect.andThen(
			connected,
			Effect.suspend(() => AtomRegistry.getResult(registry, made.runtime.atom(effect).pipe(Atom.setIdleTTL(0)))),
		);
	}
	function asks<A, E>(question: Effect.Effect<A, E, Needs>) {
		return answered(run(question), sentence);
	}

	const saved = Latch.makeUnsafe();
	let states: CommandState[] = [];
	function sends<A, E>(command: Effect.Effect<A, E, Needs>, words: (value: A) => string = () => "done") {
		const reported: CommandState[] = [];
		states = reported;
		saved.closeUnsafe();
		const followed = Effect.provideService(untilReflected(command), CommandSignal, (state) => {
			reported.push(state);
			if (state === "accepted") {
				saved.openUnsafe();
			}
		});
		return asks(Effect.map(followed, words));
	}

	let watched: HintViewer<unknown> | undefined;
	const listening = Effect.suspend(() => (watched === undefined ? Effect.die(`${person} is not listening`) : Effect.succeed(watched)));
	function hears(matches: (updates: readonly QueryUpdate[]) => boolean, name: string) {
		return Effect.flatMap(listening, ({ hints }) => until(SubscriptionRef.changes(hints), matches, { name }));
	}

	// One change starts all its reads at once, so a story lists them in the order the views were opened.
	const opened = new Set<string>();
	const settled = until(activity, (state) => isClientSettled(state) && isClientIdle(state), { name: "a page that has nothing left to do" });
	const synced = screenSync(made, registry);

	return {
		...computer.verbs,
		...screen,
		asks: (question: "the notice board" | keyof typeof questions) => {
			const answers = {
				"alice's notes": notes.of.run({ owner: "alice" }),
				"bob's notes": notes.of.run({ owner: "bob" }),
				"every note": notes.all.run(),
				"my notes": notes.mine.run(),
				"the notice board": board.read.run(),
			};
			return asks<string, unknown>(answers[question]);
		},
		asksForDoor: () => asks(Effect.map(cabin.door.run(), (stored) => JSON.stringify(stored))),
		asksForStoredDoor: () => asks(Effect.map(cabin.storedDoor.run(), ({ name }) => name)),
		asksForTrips: () => asks(Effect.map(trips.mine.run(), titles)),
		bindsTwice: (account: string) =>
			Effect.sync(() => {
				const [first, second] = [forSubject(journal, account), forSubject(journal, account)];
				return first.write.run === second.write.run ? "the same write action" : "another write action";
			}),
		cancelsTrip: (id: number, version: number) => sends(trips.cancel.run({ id, version })),
		clears: (day: number) => sends(notes.clear.run({ day })),
		closes: () => Effect.sync(() => registry.dispose()),
		commandRuns: () => Effect.sync(() => registry.get(runningCommands)),
		commandStates: () => Effect.sync(() => [...states]),
		copies: (owner: string) => sends(notes.copy.run({ owner })),
		discards: (list: string) => sends(notes.discard.run({ list })),
		edits: (id: number, text: string) => sends(notes.edit.run({ id, text })),
		heard: (count: number) =>
			Effect.map(
				hears((updates) => news(updates).length >= count, `${count} updates`),
				news,
			),
		heardBeforeConfirmed: (id: number) => {
			function confirms(update: QueryUpdate) {
				return update._tag === "Synced" && update.ids.includes(id);
			}
			return Effect.map(
				hears((updates) => updates.some(confirms), `the confirmation of command ${id}`),
				(updates) => news(updates.slice(0, updates.findIndex(confirms))),
			);
		},
		hearsWeather: (ending: "breaks" | "is refused") => {
			const heard: string[] = [];
			const weather = Stream.runForEach(cabin.weather.run({ ending }), (now) => Effect.sync(() => heard.push(now)));
			return Effect.map(asks(Effect.as(weather, "ended")), (last) => [...heard, last]);
		},
		joins: (list: string) => sends(notes.join.run({ list })),
		journalOwner: (account: string) => asks(Effect.map(Stream.runHead(forSubject(journal, account).owner.run()), Option.getOrNull)),
		keepsTrying: () => passesUntil(app, settled),
		leaves: (list: string) => sends(notes.leave.run({ list })),
		listeningEnds: () =>
			answered(
				Effect.flatMap(listening, ({ finished }) => finished),
				sentence,
			),
		listens: (question: keyof typeof questions) => {
			const headers = streamSyncHeaders(`${person}-listens`);
			const updates = Effect.flatMap(run(made.Client), (client) =>
				watchHints(client("notes.$changes", { queries: [questions[question]] }, { headers })),
			);
			return answered(
				Effect.map(updates, (viewer) => {
					watched = viewer;
					return "listening";
				}),
				sentence,
			);
		},
		moves: (id: number, list: string) => sends(notes.move.run({ id, list })),
		opens: (...views: readonly View[]) => Effect.andThen(connected, Effect.forEach(views, screen.opens, { discard: true })),
		plansTrip: (title: string, { first = 1, last = 7 }: Days = {}) => sends(trips.plan.run({ first, last, title }), tripWords),
		plansTripAgain: (ticket: bigint, { first = 1, last = 7 }: Days = {}) => sends(trips.again.run({ first, last, ticket }), tripWords),
		renamesTrip: (id: number, title: string, version: number) => sends(trips.rename.run({ id, title, version }), (next) => `now version ${next}`),
		rereadsAfter: Effect.fnUntraced(function* <E>(change: Effect.Effect<string, E, Scope.Scope>) {
			const { read } = app.backstage;
			for (const question of read.splice(0)) {
				opened.add(question);
			}
			const answer = yield* change;
			yield* synced;
			const again = read.splice(0);
			return answer === "done" ? [...opened].flatMap((question) => again.filter((other) => other === question)) : answer;
		}),
		sendsNumbered: (text: string, id: number) => {
			const headers = commandSyncHeaders({ client: `${person}-listens`, id });
			return run(Effect.flatMap(made.Client, (client) => client("notes.write", { texts: [text] }, { headers })));
		},
		settles: () => settled,
		shown: (view: View) => Effect.andThen(synced, screen.shown(view)),
		signsIn: () => {
			app.signedIn.add(person);
			return Effect.sync(() => registry.set(socketIdentity, person));
		},
		startsOpening: (view: View) => Effect.andThen(connected, screen.startsOpening(view)),
		tidies: () => sends(notes.tidy.run()),
		untilConnectionSays: (words: ConnectionStatus) =>
			passesUntil(
				app,
				Effect.andThen(
					Effect.andThen(Effect.yieldNow, passes(app, SAYS_SO_AFTER)),
					until(activity, ({ connectionStatus }) => connectionStatus === words, { name: `a page that says ${words}` }),
				),
			),
		untilSaved: () => saved.await,
		untilWaitsForConnection: () =>
			until(activity, ({ connectionStatus }) => connectionStatus === "waiting-for-connection", { name: "a command that waits for a connection" }),
		waitingFor: () => Effect.map(activity.current, waitsFor),
		writes: (text: string | readonly string[], place: Place = {}) => sends(notes.write.run({ ...place, texts: [text].flat() })),
		writesInJournal: (entry: string, { for: account, naming }: { readonly for?: string; readonly naming?: string } = {}) => {
			const { write } = account === undefined ? journal : forSubject(journal, account);
			return sends(write.run({ entry }, naming === undefined ? {} : { subject: naming }));
		},
	};
});
