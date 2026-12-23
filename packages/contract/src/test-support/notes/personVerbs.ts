import { Effect, type Scope, Stream, SubscriptionRef } from "effect";
import type { HintViewer } from "@shivaedev/test-kits/contract/testing.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { journalVerbs } from "#test/journal/verbs.ts";
import { commandVerbs } from "#test/notes/commandVerbs.ts";
import { networkVerbs } from "#test/notes/networkVerbs.ts";
import { openDevice } from "#test/notes/openDevice.ts";
import { type Door, openPage, sentence } from "#test/notes/page.ts";
import type { Question, View } from "#test/notes/questions.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";
import { timePasses } from "#test/notes/timePasses.ts";
import { updateWords } from "#test/notes/updateWords.ts";
import { tripVerbs } from "#test/trips/verbs.ts";

const reached = Effect.fnUntraced(function* (app: NotesApp, person: Person) {
	const network = app.network.get(person) ?? (yield* forwardingProxy(app.url));
	app.network.set(person, network);
	return network.url;
});

export function personVerbs(app: NotesApp, person: Person, tell: (line: string) => void) {
	const page = Effect.fnUntraced(function* (door: Door = "socket") {
		const key = `${person} by ${door}`;
		const open = Effect.flatMap(reached(app, person), (url) =>
			Effect.flatMap(openDevice(url, person), (device) => openPage(device, url, person, door)),
		);
		const found = app.pages.get(key) ?? (yield* open);
		app.pages.set(key, found);
		return found;
	});
	// One change starts all its reads at once, so a story lists them in the order the views were opened.
	const opened = new Set<string>();
	let open: HintViewer<unknown> | undefined;
	const subscription = Effect.suspend(() => (open === undefined ? Effect.die(`${person} is not listening`) : Effect.succeed(open)));
	return {
		asks: (question: Question) => {
			tell(`${person} asks for ${question}`);
			return answered(
				Effect.flatMap(page(), ({ asks }) => asks(question)),
				sentence,
			);
		},
		asksForBoard: () => {
			tell(`${person} asks for the notice board`);
			return answered(
				Effect.flatMap(page(), ({ asksForBoard }) => asksForBoard()),
				sentence,
			);
		},
		closes: () => {
			tell(`${person} closes the app`);
			return Effect.flatMap(page(), ({ closes }) => closes);
		},
		closesView: (view: View) => {
			tell(`${person} closes ${view} and keeps the app open`);
			return Effect.flatMap(page(), ({ closesView }) => closesView(view));
		},
		// The server's note that it will confirm commands on this subscription is no news to a person.
		heard: (count: number) =>
			Effect.flatMap(subscription, ({ hints }) =>
				until(
					SubscriptionRef.changes(hints).pipe(Stream.map((updates) => updates.filter(({ _tag }) => _tag !== "Syncing"))),
					(updates) => updates.length >= count,
					{ name: `${count} updates` },
				),
			).pipe(Effect.map((updates) => updates.map(updateWords))),
		heardBeforeConfirmed: (id: number) => {
			function confirms(update: QueryUpdate) {
				return update._tag === "Synced" && update.ids.includes(id);
			}
			return Effect.flatMap(subscription, ({ hints }) =>
				until(SubscriptionRef.changes(hints), (updates) => updates.some(confirms), { name: `the confirmation of command ${id}` }),
			).pipe(Effect.map((updates) => updates.slice(0, updates.findIndex(confirms)).map(updateWords)));
		},
		keepsTrying: () => {
			tell(`${person}'s app tries again until it has nothing left to do`);
			return Effect.flatMap(page(), ({ settles }) => timePasses(app.pages, settles));
		},
		listeningEnds: () =>
			answered(
				Effect.flatMap(subscription, ({ finished }) => finished),
				sentence,
			),
		listens: (questions: readonly Question[], door?: Door) => {
			tell(`${person} listens to ${questions.join(" and ")} in one subscription${door === undefined ? "" : ` by ${door}`}`);
			return answered(
				Effect.flatMap(page(door), ({ listens }) => listens(questions)).pipe(
					Effect.map((viewer) => {
						open = viewer;
						return "listening";
					}),
				),
				sentence,
			);
		},
		liveUpdates: () => Effect.flatMap(page(), ({ liveUpdates }) => liveUpdates),
		opens: (...views: readonly View[]) => {
			tell(`${person} opens ${views.join(", ")}`);
			return Effect.flatMap(page(), ({ opens }) => Effect.forEach(views, opens, { discard: true }));
		},
		pausesUpdates: () => {
			tell(`${person}'s app pauses its live updates`);
			return Effect.map(page(), ({ pauses }) => pauses(true));
		},
		received: (word: string) => Effect.map(page(), ({ device }) => device.received.some((frame) => frame.includes(word))),
		refreshes: (view: View) => {
			tell(`${person} refreshes ${view}`);
			return Effect.flatMap(page(), ({ refreshes }) => refreshes(view));
		},
		rereadsAfter: <E>(change: Effect.Effect<string, E, Scope.Scope>) =>
			Effect.gen(function* () {
				const { sync } = yield* page();
				for (const question of app.readings.read.splice(0)) {
					opened.add(question);
				}
				const answer = yield* change;
				yield* sync;
				const read = app.readings.read.splice(0);
				return answer === "done" ? [...opened].flatMap((question) => read.filter((again) => again === question)) : answer;
			}),
		resumesUpdates: () => {
			tell(`${person}'s app resumes its live updates`);
			return Effect.map(page(), ({ pauses }) => pauses(false));
		},
		sees: (view: View) =>
			Effect.map(
				Effect.flatMap(page(), ({ seen }) => seen(view)),
				(seen) => seen.at(-1) ?? "still loading",
			),
		sendsNumbered: (text: string, id: number) => {
			tell(`${person} writes "${text}" as command ${id} of the page that listens`);
			return Effect.flatMap(page(), ({ sendsNumbered }) => sendsNumbered(text, id));
		},
		settles: () => Effect.flatMap(page(), ({ settles }) => settles),
		shown: (view: View) => Effect.flatMap(page(), ({ seen, sync }) => Effect.andThen(sync, seen(view))),
		signsIn: () => {
			tell(`${person} signs in`);
			app.signedIn.add(person);
			return Effect.flatMap(page(), ({ signsIn }) => signsIn);
		},
		startsOpening: (view: View) => {
			tell(`${person} opens ${view}`);
			return Effect.flatMap(page(), ({ startsOpening }) => startsOpening(view));
		},
		takesOverTheBrowserOf: Effect.fnUntraced(function* (owner: Person) {
			tell(`${person} signs in in ${owner}'s browser, whose page is still open`);
			const hers = app.pages.get(`${owner} by socket`);
			if (hers === undefined) {
				return yield* Effect.die(`${owner} has no page open`);
			}
			hers.device.signsIn(person);
			const next = yield* openPage(hers.device, yield* reached(app, owner), person, "socket");
			yield* next.signsIn;
			app.pages.set(`${person} by socket`, next);
		}),
		untilHeldBack: (count: number) => Effect.flatMap(page(), ({ untilHeldBack }) => untilHeldBack(count)),
		untilShows: (view: View, words: string) => Effect.flatMap(page(), ({ untilShows }) => untilShows(view, words)),
		...networkVerbs(app, person, Effect.suspend(page), tell),
		...tripVerbs(person, page, tell),
		...journalVerbs(person, Effect.suspend(page), tell),
		...commandVerbs(person, Effect.suspend(page), tell),
	};
}
