import { expect } from "vitest";
import { alone, breaks, drawnByServer, offline, roomsUnknown } from "#test/alone/story.ts";

const TITLE = { label: "Title" };

alone.it(
	"ada's text is there after a reload, and bob, who signs in on the same page, sees none of it and has it no more on his device",
	[],
	function* ({ opens, presses, stored, types, value }) {
		yield* types("Emma");
		yield* opens();
		expect(value(TITLE)).toBe("Emma");

		yield* presses("Sign out");
		expect(stored()).toBe("");
		yield* presses("Sign in as bob");

		expect(value(TITLE)).toBe("");
	},
);

alone.it(
	"ada closes the form while it saves, reads in the corner that nobody was reached, and Try again adds her book with the app's own service",
	[offline],
	function* ({ added, connects, findsNoLibrary, presses, text, types }) {
		yield* types("Emma");
		yield* presses("Add book");
		yield* presses("Close the form");
		yield* findsNoLibrary();
		expect(text()).toContain("Could not reach the server.");

		yield* connects();
		yield* presses("Try again");

		expect(added()).toMatchObject([{ title: "Emma" }]);
	},
);

alone.it(
	"when the library breaks, she reads that something went wrong, the app's own log says why, and no server of Platform is asked",
	[breaks],
	function* ({ asksPlatform, logged, presses, text, types }) {
		yield* types("Emma");
		yield* presses("Add book");

		expect(text()).toContain("Something went wrong. Try again.");
		expect(logged().join()).toContain("no shelf");
		expect(asksPlatform()).toStrictEqual([]);
	},
);

alone.it(
	"two visitors of a page that a server drew once add two books with ids of their own",
	[drawnByServer],
	function* ({ added, opens, presses, types }) {
		yield* types("Emma");
		yield* presses("Add book");
		yield* opens();
		yield* types("Dune");
		yield* presses("Add book");

		const [first, second] = added();
		expect([first?.title, second?.title]).toStrictEqual(["Emma", "Dune"]);
		expect(second?.id).not.toBe(first?.id);
	},
);

alone.it("the rooms to choose from come from the app's own query, and where they can't be read she tries again", [roomsUnknown], function* (app) {
	const { added, chooses, connects, presses, text, types } = app;
	yield* types("Emma");
	expect(text()).toContain("Could not reach the server");

	yield* connects();
	yield* presses("Try again");
	yield* chooses("Attic");
	yield* presses("Add book");

	expect(added()).toMatchObject([{ room: "Attic", title: "Emma" }]);
});
