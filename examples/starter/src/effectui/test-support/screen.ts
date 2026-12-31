import { Effect } from "effect";
import type { OpenedApp } from "@shivaedev/test-kits/react/adapters/openedApp.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { appScreen } from "#effectui/test-support/openedApp.ts";
import { startWorker } from "#test-support/host.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const notesScreen = storyKit({
	...postgres,
	*create() {
		const laptop = yield* appScreen({ account: { name: "alice" }, route: "/" });
		return {
			bob: yield* notesRequests(yield* laptop.host.signedIn("bob")),
			laptop,
			phone: yield* notesRequests(laptop.visitor),
		};
	},
	inspect: ({ laptop: { history, view } }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "notes screen (Effect UI)",
	stages: [],
	verbs: ({ bob, laptop, phone }, story) => {
		const screen = uiScreenVerbs(laptop as unknown as OpenedApp, story.tell);
		return {
			...screen,
			// The kit's toasts are labelled dialogs, not alerts.
			notices: () =>
				Effect.sync(() => [...laptop.view.container.querySelectorAll("[role=dialog] p, [role=alertdialog] p")].map((node) => node.textContent)),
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
				yield* worker.jobs.runUntilIdle();
				yield* screen.sync();
			}),
		};
	},
});
