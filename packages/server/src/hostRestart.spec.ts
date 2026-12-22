import { expect } from "vitest";
import { atLeast } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, wrote } from "#test/notes-app/traits.ts";

const tabs = Array.from({ length: 12 }, (_, index) => `alice's tab ${index + 1}`);

notesApp.it(
	"after the host restarts, alice's twelve open tabs come back at different moments and all show what she saves next",
	[signedIn("alice", ...tabs), wrote("alice", "Buy milk")],
	function* ({ opens, reconnectSpread, restarts, shownIn, writes }) {
		yield* opens(tabs, ["notes"]);

		yield* restarts();
		yield* outcomes([["milliseconds between the first and the last", () => reconnectSpread(tabs), atLeast(50)]]);
		yield* writes("alice", "Call mum");

		expect(yield* shownIn(tabs, ["notes"])).toStrictEqual(tabs.map(() => ["Buy milk", "Buy milk, Call mum"]));
	},
);
