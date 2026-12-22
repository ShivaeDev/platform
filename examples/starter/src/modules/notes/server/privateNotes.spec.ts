import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#modules/notes/test-support/application.ts";
import { answer } from "#test-support/answers.ts";

app.it(
	"alice's note is missing from bob's list, and he is told that it does not exist when he opens, renames or deletes it",
	[signedIn("alice"), signedIn("bob")],
	function* ({ notesOf }) {
		const note = yield* notesOf("alice").create("Alice's private note");

		yield* outcomes([
			["bob's notes", () => notesOf("bob").list(), []],
			["bob opens it", () => answer(notesOf("bob").open(note)), "not found"],
			["bob renames it", () => answer(notesOf("bob").edit(note, "Bob was here")), "not found"],
			["bob deletes it", () => answer(notesOf("bob").delete(note)), "not found"],
			["alice's notes", () => notesOf("alice").list(), [note]],
		]);
	},
);

app.it("a visitor who is not signed in is told to sign in when listing or adding notes", [], function* ({ notesOf }) {
	yield* outcomes([
		["listing", () => answer(notesOf("visitor").list()), "sign in required"],
		["adding", () => answer(notesOf("visitor").create("Anonymous note")), "sign in required"],
	]);
});
