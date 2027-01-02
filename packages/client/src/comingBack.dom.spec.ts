import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { uses } from "#test/uses/story.ts";

uses.it(
	"when she comes back, the page from last time stands there until the app has the page of today",
	[],
	function* ({ ada, theDevice, theServer }) {
		expect(yield* theDevice.loadsPage("Ada", "/shopping")).toBe("");
		yield* ada.goes("/shopping");
		yield* ada.waits("2 seconds");
		db.entries = db.entries.filter(({ id }) => id !== "rice");
		yield* theServer.holds("shopping.list");
		expect(yield* theDevice.loadsPage("Ada", "/shopping")).toContain("Rice");
		yield* ada.opensOnly("/shopping");
		expect(yield* theDevice.shows()).toContain("Rice");
		yield* theServer.letsGo("shopping.list");
		yield* ada.looksAgain();
		expect(yield* theDevice.shows()).not.toContain("Rice");
	},
);

uses.it("the page from last time is not there for Bob, and for nobody after a sign-out", [], function* ({ ada, theDevice }) {
	yield* theDevice.loadsPage("Ada", "/shopping");
	yield* ada.goes("/shopping");
	yield* ada.waits("2 seconds");
	yield* outcomes([
		["Bob sees", () => theDevice.loadsPage("Bob", "/shopping"), ""],
		["Ada sees", () => theDevice.loadsPage("Ada", "/shopping"), expect.stringContaining("Milk")],
	]);
	yield* ada.goes("/shopping");
	yield* ada.becomes(null);
	expect(yield* theDevice.loadsPage("Ada", "/shopping")).toBe("");
});

uses.it("an address that leads on shows the page it led to last time", [], function* ({ ada, theDevice }) {
	yield* theDevice.loadsPage("Ada", "/spaces");
	yield* ada.goes("/spaces");
	yield* ada.waits("2 seconds");
	yield* outcomes([
		["she is at", () => ada.at(), "/front"],
		["the page before the app runs", () => theDevice.loadsPage("Ada", "/spaces"), expect.stringContaining("Heat: did you watch it?")],
	]);
});

uses.it("the page from last time comes without the pictures that stand in the page itself", [], function* ({ ada, theDevice }) {
	yield* theDevice.loadsPage("Ada", "/body");
	yield* ada.goes("/body");
	yield* ada.waits("2 seconds");
	yield* outcomes([
		["the browser keeps", () => theDevice.keeps(), expect.not.stringContaining("base64")],
		["the page before the app runs", () => theDevice.loadsPage("Ada", "/body"), expect.stringContaining("Photos")],
	]);
});

uses.it("a page from an earlier release is not shown, and the browser no longer has it", [], function* ({ ada, theDevice }) {
	yield* theDevice.loadsPage("Ada", "/shopping");
	yield* ada.goes("/shopping");
	yield* ada.waits("2 seconds");
	yield* theDevice.isUpdated();
	yield* outcomes([
		["the page before the app runs", () => theDevice.loadsPage("Ada", "/shopping"), ""],
		["the browser keeps", () => theDevice.keeps(), expect.not.stringContaining("LastLook")],
	]);
});

uses.it("what was ticked and chosen last time is so before the app runs", [], function* ({ ada, theDevice }) {
	db.weighIn = { ...db.weighIn, at: "07:00" };
	yield* theDevice.loadsPage("Ada", "/reminders");
	yield* ada.goes("/reminders");
	yield* ada.waits("2 seconds");
	yield* theDevice.loadsPage("Ada", "/reminders");
	expect(yield* theDevice.marks()).toStrictEqual(["07:00", "Monday", "Thursday"]);
});
