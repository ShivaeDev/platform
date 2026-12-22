import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn, sourceNoteMissing } from "#modules/notes/test-support/application.ts";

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
		const refused = yield* answered(notesOf("alice").import(7));

		yield* outcomes([
			["alice's import", refused, "failed with not found"],
			["alice's notes", () => notesOf("alice").list(), []],
		]);
	},
);
