import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const milkIsOpen = notesApp.traits(has("alice", note("Buy milk", "1 litre"), note("Call mum")), opens("alice", "/notes/1"));

for (const [failure, notices] of [
	["Conflict", ["Somebody else is changing this note."]],
	["AuthUnavailable", ["We cannot check who you are right now."]],
	["Outage", ["Your notes are out of reach. Try again in a minute."]],
	["Crash", ["The notes server broke. We have been told. Your notes are safe."]],
	["NoteLocked", ["Buy milk still has its text. This note is locked."]],
	["NoteSyncing", []],
] as const) {
	notesApp.it(
		`a command that fails with ${failure} ${notices.length === 0 ? "the app keeps silent about says nothing" : "tells her once, until the same command works"}`,
		[milkIsOpen],
		function* ({ alice, theServer }) {
			yield* theServer.fails("save", failure);

			yield* alice.presses("Clear text");
			yield* outcomes([
				["text", () => alice.field("Text"), "1 litre"],
				["notices", () => alice.noticesInFull(), notices.map((notice) => [notice])],
			]);

			yield* theServer.answersAgain();
			yield* alice.presses("Clear text");

			yield* outcomes([
				["text", () => alice.field("Text"), ""],
				["notices", () => alice.notices(), ["Cleared the text of Buy milk"]],
			]);
		},
	);
}

notesApp.it("the notice of a failed command stays while others work", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.fails("save", "Conflict");
	yield* alice.presses("Clear text");
	yield* alice.follows("All notes");

	yield* alice.presses("Delete Call mum");

	expect(yield* alice.notices()).toStrictEqual(["Somebody else is changing this note.", "Deleted Call mum"]);
});

notesApp.it("a note longer than the server takes tells her so and keeps her words", [milkIsOpen], function* ({ alice }) {
	const text = "milk ".repeat(10_000);
	yield* alice.types("Text", text);
	yield* alice.presses("Save");
	yield* outcomes([
		["editor", () => alice.editor(), { status: "Unsaved changes", text, title: "Buy milk" }],
		["notices", () => alice.notices(), ["What you sent is too large for the server. Try again with something smaller."]],
	]);
});
