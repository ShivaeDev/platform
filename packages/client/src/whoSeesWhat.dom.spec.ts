import { expect } from "vitest";
import { Forbidden, NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("each row has its own client's photos, and what is removed is theirs, with its Undo", [opens("/clients")], function* ({ ada, theServer }) {
	yield* outcomes([
		["on the screen", () => ada.finds("Cleo: 2026-11-30", "Dan: 2026-10-31"), ["Cleo: 2026-11-30", "Dan: 2026-10-31"]],
		["asked about", () => theServer.askedAbout("bodyPhotos.sets"), ["cleo", "dan"]],
	]);
	yield* ada.presses("2026-11-30");
	yield* ada.presses("Remove 2026-11-30");
	expect(yield* ada.sees()).toContain("Cleo: no photos");
	yield* ada.presses("Undo");
	yield* outcomes([
		["on the screen", () => ada.finds("Cleo: 2026-11-30"), ["Cleo: 2026-11-30"]],
		["removed from", () => theServer.askedAbout("bodyPhotos.remove"), ["cleo"]],
		["brought back to", () => theServer.askedAbout("bodyPhotos.restore"), ["cleo"]],
		["stored", db.photosOf, expect.not.objectContaining({ Ada: expect.anything() })],
	]);
});

uses.it("while Dan's photos are read, Cleo's do not stand under his name", [], function* ({ ada, theServer }) {
	yield* theServer.holds("bodyPhotos.sets for dan");
	yield* ada.opensOnly("/clients");
	yield* ada.looksAgain();
	expect(yield* ada.seesBelow("Look at Dan")).toContain("2026-11-30");
	yield* ada.pressesOnly("Look at Dan");
	expect(yield* ada.seesBelow("Look at Dan")).toMatch(/^(?=.*dan)(?!.*2026-11-30)/su);
	yield* theServer.letsGo("bodyPhotos.sets for dan");
	expect(yield* ada.seesBelow("Look at Dan")).toContain("2026-10-31");
});

uses.it("Dan's photos are refused, and Cleo's do not stand under his name", [], function* ({ ada, theServer }) {
	yield* theServer.breaks("bodyPhotos.sets for dan", new NotFound({ message: "You no longer coach Dan." }));
	yield* ada.opensOnly("/clients");
	yield* ada.settles();
	yield* ada.presses("Look at Dan");
	expect(yield* ada.seesBelow("Look at Dan")).toMatch(/^(?=.*You no longer coach Dan\.)(?!.*2026-11-30)/su);
});

uses.it("once Cleo has ended the coaching, her photos leave the open page", [opens("/clients")], function* ({ ada, theServer }) {
	yield* theServer.breaks("bodyPhotos.sets for cleo", new Forbidden({ message: "You no longer coach Cleo." }));
	yield* theServer.changes(() => undefined);
	expect(yield* ada.finds("2026-11-30", "You no longer coach Cleo.", "Dan: 2026-10-31")).toStrictEqual([
		"You no longer coach Cleo.",
		"You no longer coach Cleo.",
		"Dan: 2026-10-31",
	]);
});

uses.it("what is on its way for one client is not on its way for the other", [opens("/clients")], function* ({ ada, theServer }) {
	yield* theServer.holds("bodyPhotos.remove");
	yield* ada.presses("2026-11-30");
	yield* ada.pressesOnly("Remove 2026-11-30");
	expect(yield* ada.finds("Cleo's are changing", "Dan's are changing")).toStrictEqual(["Cleo's are changing"]);
	yield* theServer.letsGo("bodyPhotos.remove");
});

uses.it(
	"a change that was not saved for Cleo keeps its Try again when the same one works for Dan",
	[opens("/clients")],
	function* ({ ada, theServer }) {
		db.photosOf = { cleo: [{ day: "2026-11-30", id: "same" }], dan: [{ day: "2026-11-30", id: "same" }] };
		yield* theServer.changes(() => undefined);
		yield* theServer.breaks("bodyPhotos.remove for cleo", new ServiceUnavailable({ message: "" }));
		yield* ada.presses("2026-11-30");
		yield* ada.presses("Remove 2026-11-30");
		expect(yield* ada.sees()).toContain("Try again");
		yield* ada.presses("Close");
		yield* ada.presses("Look at Dan");
		yield* ada.presses("2026-11-30");
		yield* ada.presses("Remove 2026-11-30");
		expect(yield* ada.sees()).toContain("Try again");
	},
);

uses.it("nobody reads Ada's notes under Bob's name", [opens("/coached")], function* ({ ada, theServer }) {
	expect(yield* ada.sees()).toContain("Ada sleeps badly");
	yield* theServer.holds("clients.notes");
	yield* ada.pressesOnly("Bob");
	expect(yield* ada.sees()).not.toContain("Ada sleeps badly");
	yield* theServer.letsGo("clients.notes");
	expect(yield* ada.sees()).toContain("Bob ran 5 km");
});

uses.it("Ada's notes do not stay under Bob's name when his cannot be read", [opens("/coached")], function* ({ ada, theServer }) {
	yield* theServer.breaks("clients.notes", new NotFound({ message: "Not today." }));
	yield* ada.presses("Bob");
	expect(yield* ada.finds("Not today.", "Ada sleeps badly")).toStrictEqual(["Not today."]);
});

uses.it("a note that is on its way to Ada does not stand in Bob's list", [opens("/coached")], function* ({ ada, theServer }) {
	yield* theServer.holds("clients.write");
	yield* ada.pressesOnly("Write");
	expect(yield* ada.sees()).toContain("Slept 8 hours");
	yield* ada.pressesOnly("Bob");
	yield* ada.looksAgain();
	expect(yield* ada.finds("Bob ran 5 km", "Slept 8 hours")).toStrictEqual(["Bob ran 5 km"]);
	yield* theServer.letsGo("clients.write");
});

uses.it("a coach copies a day to each client, and each row reads its own client's plan", [opens("/copy-day")], function* ({ ada }) {
	expect(yield* ada.sees()).toContain("Replaces their legs");
	yield* ada.presses("Cleo");
	yield* outcomes([
		["stored for Cleo", db.days.cleo, [{ id: "cleo-new", name: "Legs" }]],
		["stored for Ada", db.days.ada, [{ id: "a1", name: "Legs" }]],
		["on the screen", () => ada.finds("Legs copied to Cleo."), ["Legs copied to Cleo."]],
	]);
});
