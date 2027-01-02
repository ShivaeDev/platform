import { expect } from "vitest";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a tick stays where she put it while the list is read again", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.list");
	yield* ada.ticksOnly("Milk");
	yield* ada.looksAgain();
	yield* outcomes([
		["stored", db.entries[0]?.inBasket, true],
		["Milk is ticked", () => ada.isTicked("Milk"), true],
	]);
	yield* theServer.letsGo("shopping.list");
	expect(yield* ada.isTicked("Milk")).toBe(true);
});

uses.it("two ticks of one row end where she left it, also when the first takes longer", [opens("/shopping")], function* ({ ada, theServer }) {
	const first = yield* theServer.delaysNext("shopping.tick");
	yield* ada.ticksOnly("Milk");
	yield* ada.ticksOnly("Milk");
	yield* ada.looksAgain();
	yield* first;
	yield* ada.settles();
	expect(yield* theServer.got("shopping.tick")).toMatchObject([{ inBasket: true }, { inBasket: false }]);
	expect(db.entries[0]?.inBasket).toBe(false);
});

uses.it(
	"a row that cannot be removed comes back, the corner says why, and Try again takes it away again",
	[opens("/shopping")],
	function* ({ ada, theServer }) {
		yield* theServer.breaks("shopping.remove", new ServiceUnavailable({ message: "Down" }));
		yield* theServer.holds("shopping.remove");
		yield* ada.pressesOnly("Remove Rice");
		expect(yield* ada.sees()).not.toContain("Rice");
		yield* theServer.letsGo("shopping.remove");
		expect(yield* ada.finds("Rice\nBob", "Down")).toStrictEqual(["Rice\nBob", "Down"]);
		yield* theServer.works("shopping.remove");
		yield* theServer.holds("shopping.remove");
		yield* ada.pressesOnly("Try again");
		yield* ada.looksAgain();
		expect(yield* ada.sees()).not.toContain("Rice\nBob");
		yield* theServer.letsGo("shopping.remove");
		expect(db.entries.map(({ id }) => id)).toStrictEqual(["milk"]);
	},
);

uses.it("the first of two ticks is refused and the second one stays", [opens("/shopping")], function* ({ ada, theServer }) {
	const first = yield* theServer.delaysNext("shopping.tick");
	yield* theServer.breaks("shopping.tick", new NotFound({ message: "No." }));
	yield* ada.ticksOnly("Milk");
	yield* ada.ticksOnly("Rice");
	yield* ada.looksAgain();
	yield* first;
	yield* ada.settles();
	expect([yield* ada.isTicked("Milk"), yield* ada.isTicked("Rice")]).toStrictEqual([false, false]);
	yield* theServer.works("shopping.tick");
	yield* ada.ticks("Rice");
	expect([yield* ada.isTicked("Milk"), yield* ada.isTicked("Rice")]).toStrictEqual([false, true]);
});

uses.it("a read that fails while a tick is shown leaves the list as the server last said it", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.tick");
	yield* ada.ticksOnly("Milk");
	yield* theServer.breaks("shopping.list", new ServiceUnavailable({ message: "Down" }));
	yield* theServer.breaks("shopping.tick", new NotFound({ message: "No." }));
	yield* theServer.tells(() => undefined);
	yield* ada.looksAgain();
	yield* theServer.letsGo("shopping.tick");
	yield* outcomes([
		["Milk is ticked", () => ada.isTicked("Milk"), false],
		["on the screen", () => ada.finds("No."), ["No."]],
	]);
});

uses.it("a removed row stays away while the list is read again", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.list");
	yield* ada.pressesOnly("Remove Rice");
	yield* ada.looksAgain();
	yield* outcomes([
		["stored", db.entries.map(({ id }) => id), ["milk"]],
		["on the screen", () => ada.finds("Rice"), []],
	]);
	yield* theServer.letsGo("shopping.list");
	expect(yield* ada.sees()).not.toContain("Rice");
});

uses.it("a tick that is saved stays while the list is out of reach for minutes", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.list");
	yield* ada.ticksOnly("Milk");
	yield* ada.looksAgain();
	yield* ada.timePasses("2 minutes");
	yield* outcomes([
		["stored", db.entries[0]?.inBasket, true],
		["Milk is ticked", () => ada.isTicked("Milk"), true],
	]);
	yield* theServer.letsGo("shopping.list");
	expect(yield* ada.isTicked("Milk")).toBe(true);
});

uses.it("a tick that the list never shows goes back a moment after the list was read", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.list");
	yield* ada.ticksOnly("Milk");
	yield* ada.looksAgain();
	db.entries = db.entries.map((each) => ({ ...each, inBasket: false }));
	yield* theServer.letsGo("shopping.list");
	yield* ada.waits("4 seconds");
	expect(yield* ada.isTicked("Milk")).toBe(false);
});

uses.it(
	"a switch she turned on and off again stays off, also when she leaves before the server has answered",
	[opens("/repositories")],
	function* ({ ada, theServer }) {
		const [first] = db.repositories;
		const was = first?.enabled;
		yield* theServer.holds("repositories.switchOn");
		yield* ada.ticksOnly(first?.name ?? "");
		yield* ada.ticksOnly(first?.name ?? "");
		yield* ada.driver.click({ name: "Elsewhere", role: "link" });
		yield* ada.looks();
		expect(yield* ada.sees()).not.toContain("Repositories");
		yield* theServer.letsGo("repositories.switchOn");
		expect(db.repositories[0]?.enabled).toBe(was);
	},
);

uses.it("a row stays gone until the last of its two commands is done", [opens("/rounds")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.remove");
	yield* ada.pressesOnly("Drop Rice");
	yield* ada.looksAgain();
	yield* outcomes([
		["sent", () => theServer.got("shopping.remove"), [{ id: "rice" }]],
		["on the screen", () => ada.finds("Rice"), []],
	]);
	yield* theServer.letsGo("shopping.remove");
	expect(yield* ada.sees()).not.toContain("Rice");
});

uses.it("two names typed over a slow network both stand in the list at once", [opens("/adding")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.add");
	yield* ada.typesOnly("Add to the list", "Flour");
	yield* ada.pressesOnly("Add");
	yield* outcomes([
		["on the screen", () => ada.finds("Flour"), ["Flour"]],
		["Add to the list", () => ada.valueOf("Add to the list"), ""],
	]);
	yield* ada.typesOnly("Add to the list", "Salt");
	yield* ada.pressesOnly("Add");
	expect(yield* ada.sees()).toContain("Flour\nSalt");
	yield* theServer.letsGo("shopping.add");
	expect(yield* ada.finds("Flour", "Salt")).toStrictEqual(["Flour", "Salt"]);
	yield* outcomes([
		["Add to the list", () => ada.valueOf("Add to the list"), ""],
		["stored", db.entries.map(({ name }) => name), ["Milk", "Rice", "Flour", "Salt"]],
	]);
});

uses.it("what a function of the app sends stands in the list at once", [opens("/adding")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.add");
	yield* ada.pressesOnly("Add Bread");
	expect(yield* ada.finds("Add Bread", "Bread")).toStrictEqual(["Bread"]);
	yield* theServer.letsGo("shopping.add");
});

uses.it("a name that was not saved goes back into the field", [opens("/adding")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.add", new NotFound({ message: "The list is gone." }));
	yield* ada.typesOnly("Add to the list", "Flour");
	yield* ada.presses("Add");
	yield* outcomes([
		["on the screen", () => ada.finds("The list is gone."), ["The list is gone."]],
		["Add to the list", () => ada.valueOf("Add to the list"), "Flour"],
	]);
});

uses.it("what she types while the last name is saved stays", [opens("/adding")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.add");
	yield* ada.typesOnly("Add to the list", "Flour");
	yield* ada.pressesOnly("Add");
	yield* ada.typesOnly("Add to the list", "Sal");
	yield* theServer.letsGo("shopping.add");
	expect(yield* ada.valueOf("Add to the list")).toBe("Sal");
});

uses.it("a day ticked while another is still being saved adds to it", [opens("/reminders")], function* ({ ada, theServer }) {
	yield* theServer.holds("reminders.planWeighIn");
	yield* ada.ticksOnly("Tuesday");
	yield* ada.ticksOnly("Wednesday");
	yield* theServer.letsGo("reminders.planWeighIn");
	yield* ada.settles();
	expect(db.weighIn.weekdays).toStrictEqual([1, 2, 3, 4]);
});
