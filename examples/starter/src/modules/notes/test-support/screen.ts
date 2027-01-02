import { Effect } from "effect";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { appScreen } from "#test-support/appScreen.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const notesScreen = storyKit({
	...postgres,
	*create() {
		const laptop = yield* appScreen({ account: { name: "alice" }, route: "/notes" });
		return {
			bob: yield* notesRequests(yield* laptop.host.signedIn("bob"), laptop.host.jobs),
			laptop,
			phone: yield* notesRequests(laptop.visitor, laptop.host.jobs),
		};
	},
	inspect: ({ laptop: { history, view } }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "notes screen",
	stages: [],
	verbs: ({ bob, laptop, phone }, story) => {
		const screen = uiScreenVerbs(laptop, story.tell);
		// The app counts the words of a saved note in a job, and the page follows.
		const appCountsWords = Effect.fn("NotesScreen.appCountsWords")(function* () {
			story.tell("the app counts the words of every note");
			yield* laptop.host.jobs.runUntilIdle();
			yield* screen.sync();
		});
		return {
			...screen,
			addsNote: Effect.fn("NotesScreen.addsNote")(function* (title: string) {
				yield* screen.enter({ label: "New note" }, title);
				yield* screen.click({ name: "Add note", role: "button" });
				yield* screen.settle();
				yield* appCountsWords();
			}),
			appCountsWords,
			bobsNotes: bob("bob", story.tell),
			notesOnHerPhone: phone("alice, on her phone,", story.tell),
			opensNote: Effect.fn("NotesScreen.opensNote")(function* (title: string) {
				yield* screen.click({ name: title, role: "link" });
				yield* screen.settle();
			}),
			savedNotes: () =>
				Effect.sync(() =>
					[...laptop.view.container.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent).join(": ")),
				),
			savesNote: Effect.fn("NotesScreen.savesNote")(function* () {
				yield* screen.click({ name: "Save note", role: "button" });
				yield* screen.settle();
			}),
		};
	},
});
