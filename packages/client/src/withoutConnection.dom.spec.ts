import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { neverSent } from "#test/uses/host/refusals.ts";
import { opens, uses } from "#test/uses/story.ts";

const UNREACHABLE = "Could not reach the server.";
const UNANSWERED = "The connection broke before the answer came.";

uses.it("two rows ticked in a tunnel fail as one notice, and its Try again sends them both", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", neverSent);
	yield* ada.ticks("Milk");
	yield* ada.ticks("Rice");
	expect(yield* ada.finds("Try again")).toStrictEqual(["Try again"]);
	yield* theServer.works("shopping.tick");
	yield* ada.presses("Try again");
	expect(db.entries.map(({ inBasket }) => inBasket)).toStrictEqual([true, true]);
	yield* ada.waits("1 second");
	expect(yield* ada.sees()).not.toContain(UNREACHABLE);
});

uses.it("one that fails again stays in the notice while the other goes through", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", neverSent);
	yield* theServer.breaks("shopping.remove", neverSent);
	yield* ada.ticks("Milk");
	yield* ada.presses("Remove Rice");
	yield* theServer.works("shopping.tick");
	yield* ada.presses("Try again");
	yield* outcomes([
		["stored", db.entries.map(({ inBasket }) => inBasket), [true, false]],
		["on the screen", () => ada.finds("Try again"), ["Try again"]],
	]);
	yield* theServer.works("shopping.remove");
	yield* ada.presses("Try again");
	expect(db.entries.map(({ id }) => id)).toStrictEqual(["milk"]);
	expect(yield* theServer.got("shopping.tick")).toStrictEqual([
		{ id: "milk", inBasket: true },
		{ id: "milk", inBasket: true },
	]);
});

uses.it("a removal that was done although its answer got lost does not claim that it failed", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.losesNextAnswer("shopping.remove");
	yield* ada.presses("Remove Rice");
	yield* outcomes([
		["stored", db.entries.map(({ id }) => id), ["milk"]],
		["on the screen", () => ada.finds("Remove Rice", UNANSWERED, UNREACHABLE), [UNANSWERED]],
	]);
});

uses.it("a second try never brings back a choice that she has changed since", [opens("/sound")], function* ({ ada, theServer }) {
	yield* theServer.breaks("sound.set", neverSent);
	yield* ada.ticks("Quiet");
	yield* theServer.works("sound.set");
	yield* ada.ticks("Loud");
	expect(db.sound).toBe("loud");
	yield* ada.waits("1 second");
	expect(yield* ada.sees()).not.toContain("Try again");
});

uses.it(
	"what she sent before she went back is done, and a lost connection is told where she is",
	[opens("/shopping")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("shopping.remove");
		yield* theServer.breaks("shopping.remove", neverSent);
		yield* ada.pressesOnly("Remove Rice");
		yield* theServer.tells(() => {
			db.matches = [{ id: "up", title: "Up" }];
		});
		yield* ada.looksAgain();
		yield* ada.pressesOnly("Show");
		yield* ada.looksAgain();
		expect(yield* ada.at()).toBe("/swipe");
		yield* theServer.letsGo("shopping.remove");
		expect(yield* ada.sees()).toContain(UNREACHABLE);
		yield* theServer.works("shopping.remove");
		yield* ada.presses("Try again");
		expect(db.entries.map(({ id }) => id)).toStrictEqual(["milk"]);
	},
);

uses.it(
	"a search that she left half typed is asked once when the phone wakes the app hours later",
	[opens("/catalog")],
	function* ({ ada, theServer }) {
		yield* ada.types("Search movies and series", "ali");
		yield* ada.waits("100 millis");
		yield* ada.waits("3 hours");
		yield* outcomes([
			["sent", () => theServer.got("items.search"), [{ text: "ali" }]],
			["Search movies and series", () => ada.valueOf("Search movies and series"), "ali"],
			["on the screen", () => ada.finds("Add: Aliens"), ["Add: Aliens"]],
		]);
	},
);

uses.it("a page that opens before anything can be read waits, and is there by itself once it can", [], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.list");
	yield* ada.opensOnly("/shopping");
	expect(yield* ada.sees()).not.toContain("Milk");
	yield* theServer.letsGo("shopping.list");
	expect(yield* ada.sees()).toContain("Milk");
});
