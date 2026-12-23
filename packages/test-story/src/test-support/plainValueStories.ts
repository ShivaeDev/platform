import type * as Effect from "effect/Effect";
import { storyKit } from "#server/storyKit.ts";

// The compiler refuses `yield*` on a plain value, so the page claims Effects to show what an author sees who only runs the story.
interface ClaimedPage {
	readonly selection: Effect.Effect<object>;
	readonly text: Effect.Effect<string>;
}

const notesPage = storyKit({
	create: () => {
		const page: ClaimedPage = JSON.parse('{"text":"Buy milk","selection":{"chosen":"Work"}}');
		return page;
	},
	name: "notes page",
	stages: [],
	verbs: (page) => ({ screen: () => page }),
});

notesPage.it("yields the text of the page", [], function* ({ screen }) {
	yield* screen().text;
});

notesPage.it("yields what a field offers", [], function* ({ screen }) {
	yield* screen().selection;
});
