import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const NO_BAR = "Invalid count value: -1";
const WRONG = "Something went wrong. Try again. Your notes are safe. Try again";

const notes = has("alice", note("Buy milk", "1 litre"), note("Call mum"));
const milkIsOpen = notesApp.traits(notes, opens("alice", "/notes/1"));

function heard(...messages: readonly string[]) {
	return messages.map((message) => ({ message, user: "alice" }));
}

notesApp.it(
	"a page that crashes while she writes says so inside the app and is reported once per try, and her words are there once it works again",
	[milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* alicesPhone.saves(1, { text: "chart: 3 -1" });
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "Could not open this page", says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR)],
		]);

		yield* alice.presses("Try again");
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "Could not open this page", says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR, NO_BAR)],
		]);

		yield* alicesPhone.saves(1, { text: "chart: 3 1" });
		yield* alice.presses("Try again");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "chart: 3 1", title: "Buy oat milk" }],
			["chart", () => alice.region("Chart"), "███\n█"],
		]);

		yield* alicesPhone.saves(1, { text: "chart: -1" });
		expect(yield* theServer.errorsHeard()).toStrictEqual(heard(NO_BAR, NO_BAR, NO_BAR));
	},
);
