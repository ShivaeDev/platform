import { Effect } from "effect";
import { expect, vi } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

const down = new ServiceUnavailable({ message: "Down." });

for (const [path, name, more, last] of [
	["/changes", "changesets.recent", "Show more", "change 40"],
	["/chats", "assistant.conversations", "Show older chats", "Chat 40"],
] as const) {
	uses.it(
		`${path}: "${more}" that failed stays, and pressed again asks again and adds each line once`,
		[opens(path)],
		function* ({ ada, theServer }) {
			yield* theServer.breaks(name, down);
			yield* ada.presses(more);
			expect(yield* ada.sees()).toContain("Down.");
			yield* theServer.works(name);
			yield* ada.presses(more);
			expect(yield* ada.finds(last)).toStrictEqual([last]);
			yield* ada.waits("1 second");
			expect(yield* ada.sees()).not.toContain("Down.");
		},
	);
}

uses.it("older ones come below those that are there", [opens("/chats")], function* ({ ada, theServer }) {
	yield* theServer.holds("assistant.conversations");
	yield* ada.pressesOnly("Show older chats");
	expect(yield* ada.sees()).toContain("Chat 20");
	yield* theServer.letsGo("assistant.conversations");
	expect(yield* ada.sees()).toContain("Chat 40");
});

uses.it("more of them, and a new one shows without a reload", [opens("/changes")], function* ({ ada, theServer }) {
	yield* ada.presses("Show more");
	yield* theServer.changes(() => {
		db.changes = [{ id: 99, words: "just saved" }, ...db.changes];
	});
	expect(yield* ada.finds("just saved", "change 39")).toStrictEqual(["just saved", "change 39"]);
});

uses.it("the button stays while older ones load, so it keeps the focus", [opens("/chats")], function* ({ ada, theServer }) {
	yield* theServer.holds("assistant.conversations");
	yield* ada.pressesOnly("Show older chats");
	expect(yield* ada.sees()).toContain("Show older chats");
	yield* theServer.letsGo("assistant.conversations");
});

uses.it("back shows as many as before", [opens("/chats")], function* ({ ada }) {
	yield* ada.presses("Show older chats");
	expect(yield* ada.sees()).toContain("Chat 40");
	yield* ada.follows("Elsewhere");
	expect(yield* ada.at()).toBe("/front");
	yield* ada.goesBack();
	yield* outcomes([
		["the address", ada.at, "/chats"],
		["on the screen", () => ada.finds("Chat 40"), ["Chat 40"]],
	]);
});

uses.it("back to a longer list draws it, also while it is read again", [opens("/messages")], function* ({ ada, theServer }) {
	yield* ada.presses("Show earlier messages");
	yield* ada.follows("Elsewhere");
	yield* theServer.holds("messages.history");
	yield* ada.leansBack();
	yield* ada.looks();
	yield* theServer.letsGo("messages.history");
	yield* theServer.holds("messages.history");
	yield* ada.looksAgain();
	yield* theServer.letsGo("messages.history");
	expect(yield* ada.sees()).toContain("2026-12-28 Rest day");
});

uses.it("the end of the list loads the next page when it comes into sight", [], function* ({ ada }) {
	const seen: (() => unknown)[] = [];
	vi.stubGlobal(
		"IntersectionObserver",
		class {
			#gone = false;
			readonly #tell: (entries: readonly object[]) => void;
			constructor(tell: (entries: readonly object[]) => void) {
				this.#tell = tell;
			}
			disconnect() {
				this.#gone = true;
			}
			observe() {
				seen.push(() => !this.#gone && this.#tell([{ isIntersecting: true }]));
			}
		},
	);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
	yield* ada.goes("/feed");
	expect(yield* ada.sees()).not.toContain("change 21");
	seen.at(-1)?.();
	yield* ada.settles();
	expect(yield* ada.sees()).toContain("change 40");
	seen.at(-1)?.();
	yield* ada.settles();
	yield* outcomes([
		["on the screen", () => ada.finds("change 50"), ["change 50"]],
		["looked for the end of the list", seen.map((looks) => typeof looks), ["function", "function"]],
	]);
});

uses.it("what she opened stays open when the photos are read again", [opens("/body")], function* ({ ada, theServer }) {
	yield* ada.presses("Show all 6");
	yield* theServer.changes(() => {
		db.photos = db.photos.slice(1);
	});
	expect(yield* ada.finds("2026-12-06", "2026-12-01")).toStrictEqual(["2026-12-06"]);
});

uses.it("what she typed on the way to something else is never searched", [opens("/catalog")], function* ({ ada, theServer }) {
	yield* ada.types("Search movies and series", "al");
	yield* ada.waits("200 millis");
	yield* ada.types("Search movies and series", "ali");
	yield* ada.waits("200 millis");
	expect(yield* theServer.got("items.search")).toStrictEqual([]);
	yield* ada.waits("100 millis");
	expect(yield* theServer.got("items.search")).toStrictEqual([{ text: "ali" }]);
});

uses.it("what a coach may not see is never asked for, and the days stay while others load", [opens("/trends")], function* ({ ada, theServer }) {
	expect(yield* ada.sees()).toContain("2007 kcal");
	yield* theServer.holds("food.days");
	yield* ada.ticksOnly("Month");
	expect(yield* ada.sees()).toContain("2007 kcal");
	yield* theServer.letsGo("food.days");
	yield* outcomes([
		["on the screen", () => ada.finds("2030 kcal"), ["2030 kcal"]],
		["sent", () => theServer.got("body.days"), []],
	]);
});

uses.it("the times come and go with what the first query says", [opens("/reminders")], function* ({ ada, theServer }) {
	expect(yield* ada.sees()).toContain("At 08:00 until your sleep arrives by itself.");
	yield* theServer.changes(() => {
		db.wantsWeighIn = false;
	});
	expect(yield* ada.sees()).not.toContain("Monday");
});
