import { Effect } from "effect";
import { expect, vi } from "vitest";
import { Forbidden, NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { api as port } from "#test/uses/api/api.ts";
import { db } from "#test/uses/db.ts";
import { GeocoderDown, GitHubUnavailable, MicrophoneFailed } from "#test/uses/host/refusals.ts";
import { engine } from "#test/uses/SimulationPage.ts";
import { opens, uses } from "#test/uses/story.ts";

const down = new ServiceUnavailable({ message: "Down." });
const UNEXPECTED = "Something went wrong. Try again.";

uses.it("a refusal is told once, below what was pressed and not in the corner", [opens("/repositories")], function* ({ ada, theServer }) {
	yield* theServer.breaks("repositories.switchOn", new GitHubUnavailable({ message: "GitHub does not answer." }));
	yield* ada.ticks("tally");
	expect(yield* ada.finds("GitHub does not answer.", "Dismiss")).toStrictEqual(["GitHub does not answer."]);
});

uses.it("an error without words of its own gets the framework's", [opens("/repositories")], function* ({ ada, theServer }) {
	yield* theServer.breaks("repositories.switchOn", new MicrophoneFailed());
	yield* ada.ticks("tally");
	expect(yield* ada.sees()).toContain("Something went wrong");
});

uses.it("a menu's choice that is refused says why on the page", [opens("/content/sword")], function* ({ ada, theServer }) {
	yield* theServer.breaks("changesets.create", new NotFound({ message: "Too many are open." }));
	yield* ada.presses("No active changeset");
	yield* ada.presses("New changeset", "menuitem");
	expect(yield* ada.finds("Too many are open.")).toStrictEqual(["Too many are open."]);
});

uses.it("a tick moves at once, a refused one moves back and its row says why", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", new NotFound({ message: "Milk is gone." }));
	yield* ada.ticks("Milk");
	expect(yield* ada.sees()).toContain("Milk is gone.");
	yield* theServer.works("shopping.tick");
	yield* ada.ticks("Milk");
	yield* outcomes([
		["stored", db.entries[0]?.inBasket, true],
		["on the screen", () => ada.finds("Milk is gone."), []],
	]);
});

uses.it("each row keeps what came of its own press", [opens("/testers")], function* ({ ada }) {
	yield* ada.presses("Invite Ada");
	yield* ada.presses("Invite Bob");
	expect(yield* ada.finds("Invite sent.", "Has no open messages.")).toStrictEqual(["Invite sent.", "Has no open messages."]);
});

uses.it("retry in the corner tells the row as well", [opens("/catalog")], function* ({ ada, theServer }) {
	yield* ada.types("Search movies and series", "alien");
	yield* ada.waits("300 millis");
	yield* theServer.breaks("items.addFromCatalog", new ServiceUnavailable({ message: "down" }));
	yield* ada.presses("Add: Alien");
	yield* theServer.works("items.addFromCatalog");
	yield* ada.presses("Try again");
	yield* outcomes([
		["stored", db.added.has("alien"), true],
		["on the screen", () => ada.finds("Added."), ["Added."]],
	]);
});

uses.it("a refusal without words is never an empty place", [], function* ({ ada, theServer }) {
	yield* theServer.breaks("notes.get", new NotFound({ message: "" }));
	yield* ada.goes("/fault/reads");
	expect(yield* ada.sees()).toContain(UNEXPECTED);
});

uses.it("a question that is forbidden is told once", [opens("/fault/reads")], function* ({ ada, theServer }) {
	yield* theServer.breaks(`notes.get {"id":"b"}`, new Forbidden({ message: "Not yours." }));
	yield* ada.presses("Other");
	expect(yield* ada.finds("Not yours.")).toStrictEqual(["Not yours."]);
});

uses.it("a simulation that fails says why below its button", [opens("/simulation")], function* ({ ada }) {
	engine.breaksAt = 0;
	yield* ada.presses("Run");
	engine.breaksAt = -1;
	expect(yield* ada.sees()).toContain("Life 0 never ends.");
});

uses.it("a search that fails says so below the box, which keeps what was typed", [opens("/town")], function* ({ ada, theServer }) {
	yield* theServer.breaks("places.towns", down);
	yield* ada.types("Town", "brem");
	yield* ada.waits("1 second");
	yield* outcomes([
		["on the screen", () => ada.finds("The towns could not be looked up."), ["The towns could not be looked up."]],
		["Town", () => ada.valueOf("Town"), "brem"],
	]);
	yield* theServer.works("places.towns");
	yield* ada.presses("Try again");
	expect(yield* ada.sees()).toContain("Bremerhaven");
	yield* theServer.breaks("places.setTown", new GeocoderDown({ message: "Nobody knows where that is." }));
	yield* ada.presses("Bremen");
	expect(yield* ada.sees()).toContain("Nobody knows where that is.");
	yield* theServer.works("places.setTown");
	yield* ada.presses("Bremen");
	expect(yield* ada.sees()).toContain("Near Bremen.");
});

uses.it("of three sets, the one that could not be saved keeps what was typed", [opens("/workout")], function* ({ ada, theServer }) {
	yield* ada.types("Reps of set 1", "8");
	yield* ada.types("Reps of set 2", "6");
	const logged = { run: port.workouts.logSet.run };
	const second = vi.spyOn(port.workouts.logSet, "run");
	second.mockImplementation((set) => (set.id === "2" ? Effect.fail(new NotFound({ message: "Gone" })) : logged.run(set)));
	yield* ada.presses("Log all");
	yield* outcomes([
		["on the screen", () => ada.finds("1 could not be saved. They are still here."), ["1 could not be saved. They are still here."]],
		["Reps of set 1", () => ada.valueOf("Reps of set 1"), ""],
		["Reps of set 2", () => ada.valueOf("Reps of set 2"), "6"],
	]);
	second.mockRestore();
	yield* ada.presses("Log all");
	yield* outcomes([
		["Reps of set 2", () => ada.valueOf("Reps of set 2"), ""],
		["saved", () => theServer.got("workouts.logSet"), [expect.objectContaining({ id: "1" }), expect.objectContaining({ id: "2" })]],
	]);
});

uses.it("a version saved meanwhile stands beside hers, and she can save over it", [opens("/editor/door")], function* ({ ada, theServer }) {
	yield* ada.types("Text", "A red door.");
	yield* theServer.changes(() => {
		db.entry = { by: "Bob", text: "A blue door.", version: 2 };
	});
	expect(yield* ada.valueOf("Text")).toBe("A red door.");
	yield* ada.presses("Save");
	yield* outcomes([
		["on the screen", () => ada.finds("Bob saved this meanwhile: A blue door."), ["Bob saved this meanwhile: A blue door."]],
		["stored", db.entry.text, "A blue door."],
	]);
	yield* ada.presses("Save mine anyway");
	expect(db.entry).toMatchObject({ text: "A red door.", version: 3 });
	expect(yield* ada.sees()).not.toContain("meanwhile");
});
