import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#modules/notes/test-support/application.ts";

app.it(
	"alice's note is missing from bob's list, and he is told that it does not exist when he opens, renames or deletes it",
	[signedIn("alice"), signedIn("bob")],
	function* ({ notesOf }) {
		const note = yield* notesOf("alice").create("Alice's private note");

		yield* outcomes([
			["bob's notes", () => notesOf("bob").list(), []],
			["bob opens it", () => answered(notesOf("bob").open(note)), "failed with not found"],
			["bob renames it", () => answered(notesOf("bob").edit(note, "Bob was here")), "failed with not found"],
			["bob deletes it", () => answered(notesOf("bob").delete(note)), "failed with not found"],
			["alice's notes", () => notesOf("alice").list(), [note]],
		]);
	},
);

app.it("a visitor who is not signed in is told to sign in when listing or adding notes", [], function* ({ notesOf }) {
	yield* outcomes([
		["listing", () => answered(notesOf("visitor").list()), "failed with unauthorized"],
		["adding", () => answered(notesOf("visitor").create("Anonymous note")), "failed with unauthorized"],
	]);
});
