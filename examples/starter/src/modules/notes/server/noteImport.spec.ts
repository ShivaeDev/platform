import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn, sourceNoteMissing } from "#modules/notes/test-support/application.ts";
import { answer } from "#test-support/answers.ts";

app.it("alice imports a note, and its title comes from the source API", [signedIn("alice")], function* ({ notesOf, sourceRequests }) {
	expect(yield* notesOf("alice").list()).toStrictEqual([]);

	const imported = yield* notesOf("alice").import(7);

	yield* outcomes([
		["the imported title", imported.title, "A note from outside"],
		["alice's notes", () => notesOf("alice").list(), [imported]],
		["requests to the source API", sourceRequests, ["GET /posts/7"]],
	]);
});

app.it(
	"when the source API has no such note, alice is told so and no note is saved",
	[signedIn("alice"), sourceNoteMissing()],
	function* ({ notesOf }) {
		const answered = yield* answer(notesOf("alice").import(7));

		yield* outcomes([
			["alice's import", answered, "not found"],
			["alice's notes", () => notesOf("alice").list(), []],
		]);
	},
);
