import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { development } from "#platform-stories/test-support/development.ts";

development.it(
	"the development server serves the app at an admin address and passes alice's new note on to her open list",
	[],
	function* ({ alicesNotes, opensHerList, servedPage }) {
		const herList = yield* opensHerList();
		expect(yield* herList.nextList()).toStrictEqual([]);

		const note = yield* alicesNotes.create("A note through the development server");

		yield* outcomes([
			["her open list", () => Effect.map(herList.nextList(), (notes) => notes.map(({ id }) => id)), [note.id]],
			["/admin/notes", () => servedPage("/admin/notes"), "the app, with hot reload"],
		]);
	},
	30_000,
);
