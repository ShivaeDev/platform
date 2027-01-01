import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { opens, shelf, visits } from "#test/shelf/story.ts";

shelf.it(
	"what a visitor typed on a finished page stays when she signs in there, and she sees what is hers",
	[visits("/guestbook")],
	function* ({ ada }) {
		yield* ada.types("Note", "half a no");
		expect(yield* ada.sees()).toContain("Hello stranger");

		yield* ada.becomes("Ada");

		yield* outcomes([
			["what she typed", () => ada.written("Note"), "half a no"],
			["greeted", () => ada.sees(), expect.stringContaining("Hello Ada")],
			["hers", () => ada.sees(), expect.stringContaining("text of mine")],
		]);

		yield* ada.follows("To the books");
		yield* outcomes([
			["where", () => ada.isAt(), { address: "/books", heading: "All books", window: "All books" }],
			["the menu of the app", () => ada.menu(), ["Your books", "All books", "Search"]],
		]);
	},
);

for (const next of ["Bob", null] as const) {
	shelf.it(
		`${next ?? "a visitor"} who comes after her on that page finds nothing that she typed or read`,
		[visits("/guestbook")],
		function* ({ ada, theServer }) {
			yield* ada.becomes("Ada");
			yield* ada.types("Note", "half a no");
			yield* theServer.holds("mine");

			yield* ada.becomes(next);

			yield* outcomes([
				["the field", () => ada.written("Note"), ""],
				["greeted", () => ada.sees(), expect.stringContaining(next === null ? "Hello stranger" : "Hello Bob")],
				["hers", () => ada.sees(), expect.not.stringContaining("text of mine")],
			]);
		},
	);
}

shelf.it("somebody who signs in after her sees what is theirs on the same page", [visits("/guestbook")], function* ({ ada }) {
	yield* ada.becomes("Ada");
	yield* ada.becomes(null);
	yield* ada.types("Note", "of a stranger");

	yield* ada.becomes("Bob");

	yield* outcomes([
		["the field", () => ada.written("Note"), "of a stranger"],
		["greeted", () => ada.sees(), expect.stringContaining("Hello Bob")],
		["theirs", () => ada.sees(), expect.stringContaining("text of mine")],
	]);
});

shelf.it("a finished page that she opens from inside the app keeps what she read elsewhere at hand", [opens("/books")], function* ({ ada }) {
	yield* ada.landsOn("/guestbook");
	yield* ada.types("Note", "half a no");

	yield* ada.becomes("Ada", { keepsLoans: true });

	expect(yield* ada.written("Note")).toBe("half a no");
	yield* ada.becomes(null);
	expect(yield* ada.written("Note")).toBe("");
});

shelf.it(
	"a visitor who tries the app keeps what they typed, and what is sent next is sent as the guest",
	[visits("/guestbook")],
	function* ({ ada }) {
		yield* ada.types("Note", "half a no");

		yield* ada.presses("Try it");

		yield* outcomes([
			["the field", () => ada.written("Note"), "half a no"],
			["greeted", () => ada.sees(), expect.stringContaining("Hello Guest")],
			["the connection", () => ada.sees(), expect.stringContaining("Sent after 1 new connection")],
		]);
	},
);
