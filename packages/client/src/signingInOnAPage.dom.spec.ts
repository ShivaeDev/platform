import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { missesOnce, opens, shelf, visits, visitsRemembered, visitsUnrecognized } from "#test/shelf/story.ts";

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

		const screens = ada.seesThroughout();
		yield* ada.follows("To the books");
		expect(screens().filter((screen) => !/Guestbook|All books/u.test(screen))).toStrictEqual([]);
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

			const screens = ada.seesThroughout();
			yield* ada.becomes(next);

			const mixed = screens().filter((screen) => screen.includes("text of mine") && !screen.includes("Hello Ada"));
			yield* outcomes([
				["the field", () => ada.written("Note"), ""],
				["greeted", () => ada.sees(), expect.stringContaining(next === null ? "Hello stranger" : "Hello Bob")],
				["hers", () => ada.sees(), expect.not.stringContaining("text of mine")],
				["hers, for a moment", mixed, []],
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
		["the signature", () => ada.sees(), expect.stringContaining("Signed Bob")],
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

for (const comes of [visits, visitsUnrecognized]) {
	shelf.it(
		"a visitor who tries the app keeps what they typed, and what is sent next is sent as the guest",
		[comes("/guestbook")],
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
}

shelf.it("a guest who tries the app again asks for no second guest", [visits("/guestbook")], function* ({ ada }) {
	yield* ada.presses("Try it");

	yield* ada.presses("Try it");

	expect(yield* ada.askedForGuests()).toStrictEqual(["Guest"]);
});

shelf.it(
	"what follows waits for the guest's connection when the app first fails to learn who they are",
	[missesOnce("/guestbook")],
	function* ({ ada }) {
		yield* ada.presses("Try it");

		expect(yield* ada.sees()).toContain("Sent after 1 new connection");
	},
);

shelf.it(
	"whoever is there instead of somebody whom the device remembered finds nothing of theirs",
	[visitsRemembered("/guestbook")],
	function* ({ ada, theServer }) {
		expect(yield* ada.sees()).toContain("Hello Ada");
		yield* ada.types("Note", "half a no");
		yield* theServer.holds("mine");

		yield* ada.turnsOutToBe("Bob");

		yield* outcomes([
			["greeted", () => ada.sees(), expect.stringContaining("Hello Bob")],
			["the field", () => ada.written("Note"), ""],
			["hers", () => ada.sees(), expect.not.stringContaining("text of mine")],
		]);
	},
);

shelf.it("her steps and her drafts go when somebody takes her place on a page that stayed", [visits("/guestbook")], function* ({ ada }) {
	yield* ada.becomes("Ada");
	yield* ada.keepsDraft();

	yield* ada.becomes("Bob");

	expect(yield* ada.leavesBehind()).toStrictEqual([]);
});

shelf.it("what she typed stays when she goes further down on the page", [opens("/guestbook")], function* ({ ada }) {
	yield* ada.types("Note", "half a no");

	yield* ada.follows("Further down");

	expect(yield* ada.written("Note")).toBe("half a no");
});
