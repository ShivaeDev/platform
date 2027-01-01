import { expect } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a page left open tells the server once that she saw it", [], function* ({ ada, theServer }) {
	yield* theServer.breaks("items.markSeen", new ServiceUnavailable({ message: "Down." }));
	yield* ada.opensOnly("/attempts/seen");
	yield* ada.looksAgain();
	yield* ada.looksAgain();
	expect(yield* theServer.got("items.markSeen")).toStrictEqual([{ itemId: "a" }]);
});

uses.it("a page that has nothing for her leads on by itself", [opens("/attempts/leaves")], function* ({ ada, theServer }) {
	yield* theServer.changes(() => {
		db.notes = [];
	});
	expect(yield* ada.at()).toBe("/shopping");
});

uses.it("two pieces of news at once are both told", [opens("/attempts/told")], function* ({ ada }) {
	expect(yield* ada.finds("News: a, b")).toStrictEqual(["News: a, b"]);
});

uses.it("twenty pieces of news at once are all told", [opens("/attempts/news")], function* ({ ada, theServer }) {
	const news = Array.from({ length: 20 }, (_, at) => ({ id: `n${at}`, words: `News ${at}.` }));
	yield* theServer.changes(() => {
		db.notes = news;
	});
	const words = news.map((each) => each.words);
	expect(new Set(yield* ada.finds(...words))).toStrictEqual(new Set(words));
});

uses.it("a number that a page makes of an answer is there, and typing beside it works", [opens("/attempts/counted")], function* ({ ada }) {
	yield* ada.types("Words", "hello");
	yield* outcomes([
		["on the screen", () => ada.finds("2 notes"), ["2 notes"]],
		["what she typed", () => ada.valueOf("Words"), "hello"],
	]);
});

uses.it("what a part is told while it is still being drawn arrives", [opens("/attempts/early")], function* ({ ada }) {
	expect(yield* ada.finds("Heard what came early")).toStrictEqual(["Heard what came early"]);
});
