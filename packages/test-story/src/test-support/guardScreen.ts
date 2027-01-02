import { Effect } from "effect";
import { storyKit } from "#server/storyKit.ts";

export const guardScreen = storyKit({
	clock: "test",
	create: () => ({}),
	name: "console error guard",
	stages: [],
	verbs: (_engine, story) => ({
		holdsConsoleError: () =>
			Effect.sync(() => {
				story.tell("replace console.error without restoring it");
				console.error = () => undefined;
			}),
		logsError: () =>
			Effect.sync(() => {
				story.tell("log an error on the browser's console");
				// Effect's Console keeps its lines to itself in a test.
				const { error } = console;
				error("The page lost its news");
			}),
	}),
});
