import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { opens, shelf, visits } from "#test/shelf/story.ts";

shelf.it(
	"no letter is lost when she types faster than the server answers, and Back leaves the search whole",
	[opens("/")],
	function* ({ ada, theServer }) {
		yield* ada.follows("Search");
		expect(yield* ada.sees()).toContain("Nothing asked");
		yield* ada.types("Note", "half a no");
		yield* theServer.holds("search");
		yield* ada.typesOn("Words", "green tea");
		yield* theServer.letsGo("search");
		yield* outcomes([
			["address", () => ada.address(), "/search?q=green+tea"],
			["found", () => ada.sees(), expect.stringContaining("text of search green tea")],
			["words", () => ada.written("Words"), "green tea"],
			["what she typed elsewhere", () => ada.written("Note"), "half a no"],
		]);

		yield* ada.goesBack();

		expect(yield* ada.address()).toBe("/");
	},
);

shelf.it("a link to what is asked fills the box, is marked, and the page's own way back passes every filter", [opens("/")], function* ({ ada }) {
	yield* ada.follows("Search");
	yield* ada.follows("About tea");
	yield* ada.follows("About rice");
	yield* outcomes([
		["marked", () => ada.marked(), ["Search", "About rice"]],
		["words", () => ada.written("Words"), "rice"],
	]);

	yield* ada.follows("Leave the search");

	expect(yield* ada.isAt()).toMatchObject({ address: "/", heading: "Your books" });
});

shelf.it("a link to another search is announced once, also when its answer takes a while", [opens("/")], function* ({ ada, theServer }) {
	yield* ada.follows("Search");
	yield* theServer.holds("search");
	const heard = ada.hearsThroughout();

	yield* ada.follows("About tea");
	yield* theServer.letsGo("search");
	yield* ada.settles();

	expect(heard()).toStrictEqual(["Loading…", "Search"]);
});

shelf.it("a search that she types is announced once its slow answer is there", [opens("/")], function* ({ ada, theServer }) {
	yield* ada.follows("Search");
	yield* theServer.holds("search");
	const heard = ada.hearsThroughout();

	yield* ada.typesOn("Words", "t");
	yield* theServer.letsGo("search");
	yield* ada.settles();

	expect(heard()).toStrictEqual(["Loading…", "Search"]);
});

shelf.it("what she closes and what she saved stay out of her way back", [opens("/")], function* ({ ada }) {
	yield* ada.follows("All books");
	yield* ada.follows("Open one");
	expect(yield* ada.sees()).toContain("Close");
	yield* ada.presses("Close");
	expect(yield* ada.address()).toBe("/books");
	yield* ada.follows("Add a book");
	yield* ada.presses("Save");
	expect(yield* ada.address()).toBe("/books/saved");
	yield* ada.follows("Back to the books");
	expect(yield* ada.address()).toBe("/books");

	yield* ada.goesBack();

	expect(yield* ada.address()).toBe("/");
});

shelf.it("people and visitors have a page of their own at one address, and the filter works on hers", [visits("/")], function* ({ ada }) {
	expect(yield* ada.isAt()).toStrictEqual({ address: "/", heading: "Books for everybody", window: "Books for everybody" });
	yield* ada.becomes("Ada");
	expect(yield* ada.isAt()).toMatchObject({ heading: "Your books" });

	yield* ada.follows("Only new ones");

	yield* outcomes([
		["address", () => ada.address(), "/?filter=new"],
		["page", () => ada.sees(), expect.stringContaining("text of home new")],
	]);
});

shelf.it("whoever is invited signs up first and then stands where the invitation leads", [visits("/join/abc")], function* ({ ada }) {
	expect(yield* ada.isAt()).toMatchObject({ address: "/sign-up?returnTo=%2Fjoin%2Fabc", heading: "Sign up" });
	yield* ada.follows("I have an account");
	expect(yield* ada.address()).toBe("/sign-in?returnTo=%2Fjoin%2Fabc");

	yield* ada.becomes("Ada");

	expect(yield* ada.isAt()).toStrictEqual({ address: "/join/abc", heading: "Join with abc", window: "Join with abc" });
});

for (const [link, address, heading] of [
	["the rest of an address", "/files/a%20b/%C3%A9.txt", "a b/é.txt"],
	["a date", "/days/2026-01-02", "Read on 2026-01-02"],
	["an old address that moved", "/book/one", "text of one"],
	["an old address that the new page cannot read", "/day/someday", "Page not found"],
] as const) {
	shelf.it(`a link to ${link} opens what it names`, [opens(address)], function* ({ ada }) {
		expect(yield* ada.isAt()).toMatchObject({ heading });
	});
}

shelf.it("a link to a file of the server is the browser's, so her page stays", [opens("/files/tea.txt")], function* ({ ada }) {
	yield* ada.follows("Save it");

	expect(yield* ada.isAt()).toMatchObject({ address: "/files/tea.txt", heading: "tea.txt" });
});

shelf.it("a link that crashes takes only itself away", [opens("/crashes/link")], function* ({ ada }) {
	expect(yield* ada.isAt()).toMatchObject({ heading: "One bad link" });
});
