import { Effect, SubscriptionRef } from "effect";
import { TestClock } from "effect/testing";
import type { HintViewer } from "@shivaedev/test-kits/contract/testing.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { type Door, openPage, type Question, sentence } from "#test/notes/page.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";

function updateWords(update: QueryUpdate) {
	switch (update._tag) {
		case "Result":
			return String(update.value);
		case "QueryReadDenied":
			return sentence(update);
		default:
			return update._tag;
	}
}

export function personVerbs(app: NotesApp, person: Person, tell: (line: string) => void) {
	const page = Effect.fnUntraced(function* (door: Door = "socket") {
		const key = `${person} by ${door}`;
		const opened = app.pages.get(key) ?? (yield* openPage(app.url, person, door));
		app.pages.set(key, opened);
		return opened;
	});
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
		heard: (count: number) =>
			Effect.flatMap(subscription, ({ hints }) =>
				until(SubscriptionRef.changes(hints), (updates) => updates.length >= count, { name: `${count} updates` }),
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
		opens: (question: Question) => {
			tell(`${person} opens ${question}`);
			return Effect.flatMap(page(), ({ opens }) => opens(question));
		},
		refreshes: (question: Question) => {
			tell(`${person} refreshes ${question}`);
			return Effect.flatMap(page(), ({ refreshes }) => refreshes(question));
		},
		shown: (question: Question) => Effect.flatMap(page(), ({ shown }) => shown(question)),
		signsIn: () => {
			tell(`${person} signs in`);
			app.signedIn.add(person);
			return Effect.flatMap(page(), ({ signsIn }) => signsIn);
		},
		untilShows: (question: Question, words: string) => Effect.flatMap(page(), ({ untilShows }) => untilShows(question, words)),
		waitsMinute: () => {
			tell(`${person} leaves the page open for a minute`);
			return TestClock.adjust("1 minute");
		},
		writes: (text: string) => {
			tell(`${person} writes the note "${text}"`);
			return answered(
				Effect.flatMap(page(), ({ writes }) => writes(text)),
				sentence,
			);
		},
	};
}
