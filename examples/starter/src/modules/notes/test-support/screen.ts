import { DateTime, Effect } from "effect";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { startWorker } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const notesScreen = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const laptop = yield* appScreen({ account: { name: "alice" }, route: "/" });
		return {
			bob: yield* notesRequests(yield* signedInVisitor(laptop.host, "bob")),
			laptop,
			phone: yield* notesRequests(laptop.visitor),
		};
	},
	inspect: ({ laptop: { history, view } }) => ({ route: history.location.pathname, text: view.container.textContent }),
	layer: postgres,
	name: "notes screen",
	runIf: testDatabase,
	stages: [],
	verbs: ({ bob, laptop, phone }, story) => {
		const screen = uiScreenVerbs(laptop, story.tell);
		return {
			...screen,
			addsNote: Effect.fn("NotesScreen.addsNote")(function* (title: string) {
				yield* screen.enter({ label: "New note" }, title);
				yield* screen.click({ name: "Add note", role: "button" });
				yield* screen.settle();
			}),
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
			workerCountsWords: Effect.fn("NotesScreen.workerCountsWords")(function* () {
				story.tell("the worker starts and counts the words of every note");
				const worker = yield* startWorker();
				yield* worker.finishesJobs();
				yield* screen.sync();
			}),
		};
	},
});
