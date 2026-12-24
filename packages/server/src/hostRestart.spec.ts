import { expect } from "vitest";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, wrote } from "#test/notes-app/traits.ts";

const tabs = Array.from({ length: 12 }, (_, index) => `alice's tab ${index + 1}`);

notesApp.it(
	"after the host restarts, alice's twelve open tabs come back and all show what she saves next",
	[signedIn("alice", ...tabs), wrote("alice", "Buy milk")],
	function* ({ comeBack, opens, restarts, shownIn, writes }) {
		yield* opens(tabs, ["notes"]);

		yield* restarts();
		yield* comeBack(tabs);
		yield* writes("alice", "Call mum");

		expect(yield* shownIn(tabs, ["notes"])).toStrictEqual(tabs.map(() => ["Buy milk", "Buy milk, Call mum"]));
	},
);
