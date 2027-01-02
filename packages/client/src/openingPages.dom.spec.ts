import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keepsLoansAndOpens, lost, opens, shelf, unanswered } from "#test/shelf/story.ts";

shelf.it(
	"of three links pressed one after the other the last one counts, also when the first is answered last",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("two");
		yield* ada.follows("Book two");
		yield* ada.follows("Book lost");
		yield* ada.follows("Book three");
		yield* theServer.letsGo("two");

		expect(yield* ada.isAt()).toStrictEqual({ address: "/books/three", heading: "text of three", window: "text of three" });
	},
);

shelf.it(
	"while the next page is on its way she keeps the page she had, and Back leaves her there with what she typed",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* ada.types("Note", "half a no");
		yield* theServer.holds("two");
		yield* ada.follows("Book two");
		expect(yield* ada.isAt()).toStrictEqual({ address: "/books/two", heading: "text of one", window: "text of one" });

		yield* ada.goesBack();

		yield* outcomes([
			["where", () => ada.isAt(), { address: "/books/one", heading: "text of one", window: "text of one" }],
			["what she typed", () => ada.written("Note"), "half a no"],
		]);
	},
);

const STILL_LOADING = expect.stringContaining("Still loading. Your connection may be slow or gone.");

shelf.it(
	"the first page she opens says after a while that nothing comes, until it is there",
	[unanswered("one"), opens("/books/one")],
	function* (verbs) {
		const { ada, timePasses, theServer } = verbs;
		yield* timePasses("5 seconds");
		yield* outcomes([["waiting", () => ada.sees(), STILL_LOADING]]);

		yield* theServer.letsGo("one");
		yield* timePasses("1 second");

		yield* outcomes([
			["heading", () => ada.isAt(), expect.objectContaining({ heading: "text of one" })],
			["told", () => ada.sees(), expect.not.stringContaining("Still loading")],
		]);
	},
);

shelf.it(
	"what does not exist says so in the page's own words, stays until the next page is there and is looked for again",
	[lost("lost"), opens("/books/lost")],
	function* ({ ada, theServer }) {
		const missing = { address: "/books/lost", heading: "No such book", window: "No such book" };
		expect(yield* ada.isAt()).toStrictEqual(missing);
		yield* theServer.holds("one");
		yield* ada.landsOn("/books/one");
		expect(yield* ada.isAt()).toStrictEqual({ ...missing, address: "/books/one" });
		yield* theServer.letsGo("one");
		expect(yield* ada.isAt()).toMatchObject({ heading: "text of one" });
		yield* theServer.hasAgain("lost");

		yield* ada.follows("Book lost");

		expect(yield* ada.isAt()).toStrictEqual({ address: "/books/lost", heading: "text of lost", window: "text of lost" });
	},
);

shelf.it(
	"what is deleted while she reads it stays on the screen, and she hears that it is gone",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.loses("one");

		yield* ada.presses("Refresh");

		yield* outcomes([
			["heading", () => ada.isAt(), expect.objectContaining({ heading: "text of one" })],
			["told", () => ada.sees(), expect.stringContaining("There is no one")],
		]);
	},
);

shelf.it(
	"a book that she deletes herself is not reported as gone while the next page is on its way",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("home");

		yield* ada.presses("Delete");

		expect(yield* ada.sees()).not.toContain("There is no one");
		yield* theServer.letsGo("home");
		expect(yield* ada.isAt()).toStrictEqual({ address: "/", heading: "Your books", window: "Your books" });
	},
);

shelf.it(
	"a page that cannot be read says so under its own name, and is asked for again when she comes back to it",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.breaks("two");
		yield* ada.follows("Book two");
		expect(yield* ada.isAt()).toStrictEqual({ address: "/books/two", heading: "Could not open this page", window: "Could not open this page" });
		yield* ada.goesBack();
		yield* theServer.hasAgain("two");

		yield* ada.follows("Book two");

		expect(yield* ada.isAt()).toStrictEqual({ address: "/books/two", heading: "text of two", window: "text of two" });
	},
);

shelf.it("what a filter shows never stands under the name of another one that could not be read", [opens("/")], function* ({ ada, theServer }) {
	expect(yield* ada.sees()).toContain("text of home all");
	yield* theServer.breaks("home new");

	yield* ada.follows("Only new ones");

	yield* outcomes([
		["address", () => ada.address(), "/?filter=new"],
		["page", () => ada.sees(), expect.not.stringContaining("text of home all")],
	]);
});

shelf.it(
	"a page whose code does not come leaves the page before it, and Try again opens it once the code comes",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.losesItsCode();
		yield* ada.landsOn("/late");
		expect(yield* ada.sees()).toContain("Could not reach the server");
		yield* theServer.hasItsCodeAgain();

		yield* ada.presses("Try again");

		expect(yield* ada.isAt()).toStrictEqual({ address: "/late", heading: "Late", window: "Late" });
	},
);

shelf.it(
	"a fault in the code of a page reaches the host, and code that did not come does not",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.losesItsCode();
		yield* ada.landsOn("/late");
		yield* theServer.breaksItsCode("rows is not a function");

		yield* ada.presses("Try again");

		expect(yield* theServer.hasHeardOf()).toStrictEqual([expect.stringContaining("rows is not a function")]);
	},
);

shelf.it(
	"pages in one frame keep it with what she typed there, and its heading when one of them cannot be read",
	[opens("/shelves/a")],
	function* ({ ada, theServer }) {
		yield* ada.types("Note", "half a no");
		yield* theServer.breaks("readers of a");

		yield* ada.follows("Its readers");

		yield* outcomes([
			["where", () => ada.isAt(), { address: "/shelves/a/readers", heading: "Shelf a", window: "Readers" }],
			["what she typed", () => ada.written("Note"), "half a no"],
		]);
	},
);

shelf.it(
	"a page that only some may read is gone with its name and its link as soon as she may not, also while the next one is on its way",
	[keepsLoansAndOpens("/loans")],
	function* ({ ada, theServer }) {
		expect(yield* ada.menu()).toContain("Loans");
		yield* theServer.holds("search");
		yield* ada.landsOn("/search?q=tea");
		expect(yield* ada.isAt()).toMatchObject({ heading: "text of loans" });

		yield* ada.becomes("Ada");

		yield* outcomes([
			["window", () => ada.isAt(), expect.not.objectContaining({ window: "text of loans" })],
			["menu", () => ada.menu(), ["Your books", "All books", "Search"]],
			["page", () => ada.sees(), expect.not.stringContaining("text of loans")],
		]);
	},
);

shelf.it("whoever loses the right to the open page is told what a stranger is told", [keepsLoansAndOpens("/loans")], function* ({ ada }) {
	yield* ada.becomes("Ada");

	expect(yield* ada.isAt()).toStrictEqual({ address: "/loans", heading: "Page not found", window: "Page not found" });
});

shelf.it(
	"a session that ends while the code of a page is on its way leads to the sign-in and back to that page",
	[opens("/books/one")],
	function* ({ ada, theServer }) {
		yield* theServer.holdsItsCode();
		yield* ada.landsOn("/late");
		yield* ada.becomes(null);
		yield* theServer.letsItsCodeGo();
		expect(yield* ada.isAt()).toStrictEqual({ address: "/sign-in?returnTo=%2Flate", heading: "Sign in", window: "Sign in" });

		yield* ada.becomes("Ada");

		expect(yield* ada.isAt()).toStrictEqual({ address: "/late", heading: "Late", window: "Late" });
	},
);

for (const [part, address] of [
	["frame", "/crashes/frame"],
	["queries", "/crashes/queries"],
	["title", "/crashes/title"],
] as const) {
	shelf.it(`a page whose ${part} crashes says so and leaves her the menu`, [opens(address)], function* ({ ada }) {
		yield* outcomes([
			["menu", () => ada.menu(), ["Your books", "All books", "Search"]],
			["page", () => ada.sees(), expect.stringContaining("Try again")],
		]);
	});
}

shelf.it(
	"what a part keeps for a person is there when she comes back, and gone for the next person and after she signs out",
	[opens("/memo")],
	function* ({ ada }) {
		yield* ada.presses("Keep the memo");
		yield* ada.follows("Your books");
		yield* ada.landsOn("/memo");
		expect(yield* ada.sees()).toContain("Kept: buy tea");

		yield* ada.becomes("Bob");
		expect(yield* ada.sees()).toContain("Kept: nothing");

		yield* ada.becomes("Ada");
		expect(yield* ada.sees()).toContain("Kept: nothing");
	},
);
