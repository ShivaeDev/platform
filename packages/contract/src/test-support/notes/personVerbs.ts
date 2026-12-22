import { Effect, type Scope, Stream, SubscriptionRef } from "effect";
import { TestClock } from "effect/testing";
import type { HintViewer } from "@shivaedev/test-kits/contract/testing.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { commandVerbs } from "#test/notes/commandVerbs.ts";
import { type Door, openPage, sentence } from "#test/notes/page.ts";
import type { Question, View } from "#test/notes/questions.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";
import { timePasses } from "#test/notes/timePasses.ts";
import { updateWords } from "#test/notes/updateWords.ts";

// Each person has a network of their own, which a story can take away from them.
const reached = Effect.fnUntraced(function* (app: NotesApp, person: Person) {
	const network = app.network.get(person) ?? (yield* forwardingProxy(app.url));
	app.network.set(person, network);
	return network.url;
});

export function personVerbs(app: NotesApp, person: Person, tell: (line: string) => void) {
	const page = Effect.fnUntraced(function* (door: Door = "socket") {
		const key = `${person} by ${door}`;
		const opened = app.pages.get(key) ?? (yield* openPage(yield* reached(app, person), person, door));
		app.pages.set(key, opened);
		return opened;
	});
	let returned: Effect.Effect<void> = Effect.void;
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
		// The server's note that it will confirm commands on this subscription is no news to a person.
		heard: (count: number) =>
			Effect.flatMap(subscription, ({ hints }) =>
				until(
					SubscriptionRef.changes(hints).pipe(Stream.map((updates) => updates.filter(({ _tag }) => _tag !== "Syncing"))),
					(updates) => updates.length >= count,
					{ name: `${count} updates` },
				),
			).pipe(Effect.map((updates) => updates.map(updateWords))),
		listeningEnds: () =>
			answered(
				Effect.flatMap(subscription, ({ finished }) => finished),
				sentence,
			),
		listens: (questions: readonly Question[], door?: Door) => {
			tell(`${person} listens to ${questions.join(" and ")} in one subscription${door === undefined ? "" : ` by ${door}`}`);
			return answered(
				Effect.flatMap(page(door), ({ listens }) => listens(questions)).pipe(
					Effect.map((opened) => {
						open = opened;
						return "listening";
					}),
				),
				sentence,
			);
		},
		liveUpdates: () => Effect.flatMap(page(), ({ liveUpdates }) => liveUpdates),
		losesConnection: () => {
			tell(`${person} loses the connection`);
			return Effect.gen(function* () {
				const { untilOffline } = yield* page();
				const next = yield* Effect.sync(() => app.network.get(person)?.disconnect());
				returned = yield* Effect.cached(Effect.promise(async () => next));
				yield* untilOffline;
			});
		},
		opens: (...views: readonly View[]) => {
			tell(`${person} opens ${views.join(", ")}`);
			return Effect.flatMap(page(), ({ opens }) => Effect.forEach(views, opens, { discard: true }));
		},
		pausesUpdates: () => {
			tell(`${person}'s app pauses its live updates`);
			return Effect.map(page(), ({ pauses }) => pauses(true));
		},
		reconnects: () => {
			tell(`${person} is connected again`);
			app.network.get(person)?.online();
			return timePasses(Effect.suspend(() => returned));
		},
		refreshes: (view: View) => {
			tell(`${person} refreshes ${view}`);
			return Effect.flatMap(page(), ({ refreshes }) => refreshes(view));
		},
		// Which questions were read again for this page, in a fixed order because one change starts them all at once.
		rereadsAfter: <E>(change: Effect.Effect<string, E, Scope.Scope>) =>
			Effect.gen(function* () {
				const { sync } = yield* page();
				app.readings.read.length = 0;
				const answer = yield* change;
				yield* sync;
				return answer === "done" ? app.readings.read.splice(0).sort() : answer;
			}),
		resumesUpdates: () => {
			tell(`${person}'s app resumes its live updates`);
			return Effect.map(page(), ({ pauses }) => pauses(false));
		},
		// What the page shows at this moment, while something may still be on its way.
		sees: (view: View) =>
			Effect.map(
				Effect.flatMap(page(), ({ seen }) => seen(view)),
				(seen) => seen.at(-1) ?? "still loading",
			),
		sendsNumbered: (text: string, id: number) => {
			tell(`${person} writes "${text}" as command ${id} of the page that listens`);
			return Effect.flatMap(page(), ({ sendsNumbered }) => sendsNumbered(text, id));
		},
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
		untilHeldBack: (count: number) => Effect.flatMap(page(), ({ untilHeldBack }) => untilHeldBack(count)),
		untilShows: (view: View, words: string) => Effect.flatMap(page(), ({ untilShows }) => untilShows(view, words)),
		waitsMinute: () => {
			tell(`${person} leaves the page open for a minute`);
			return TestClock.adjust("1 minute");
		},
		...commandVerbs(person, Effect.suspend(page), tell),
	};
}
