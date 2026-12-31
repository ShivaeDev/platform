import { expect } from "vitest";
import { usesStory } from "#test/usesStory.ts";

usesStory.it("leaving a space asks first, waits for the server and tells the page", [], function* (page) {
	yield* page.presses("Leave");
	expect(page.openWith()).toStrictEqual([["alertdialog", "Leave “Us two”?", "Your answers here are deleted. Items you added stay."]]);
	page.serverHolds();
	yield* page.presses("Leave space");
	yield* page.closes();
	expect(page.open()).toStrictEqual(["Leave “Us two”?"]);
	yield* page.serverAnswers();
	expect([page.open(), page.told(), page.calls()]).toStrictEqual([[], "left", [["spaces.leave", { id: "s1" }]]]);
	expect(page.focused()).toBe("Leave");
});

usesStory.it("when leaving fails, the question stays and says so", [], function* (page) {
	yield* page.presses("Leave");
	page.serverFails();
	yield* page.presses("Leave space");
	expect(page.open()).toStrictEqual(["Leave “Us two”?"]);
	expect(page.text("[role=alertdialog] [role=alert]")).toBe("Something went wrong. Try again.");
});

usesStory.it("a menu asks before it discards", [], function* (page) {
	yield* page.presses("Actions for Winter items");
	yield* page.presses("Discard");
	expect(page.openWith().map(([role]) => role)).toStrictEqual(["alertdialog"]);
	yield* page.presses("Discard");
	expect([page.open(), page.calls()]).toStrictEqual([[], [["changesets.discard", { id: "c1" }]]]);
});

usesStory.it("a new household is saved and its sheet closes", [], function* (page) {
	yield* page.presses("New household");
	yield* page.types("Household name", "Lake");
	yield* page.presses("Save");
	expect(page.open()).toStrictEqual([]);
	expect(page.calls().map(([name]) => name)).toStrictEqual(["household.create"]);
});

usesStory.it("leaving a household closes the question and the sheet", [], function* (page) {
	yield* page.presses("Home");
	yield* page.presses("Leave household");
	expect(page.openWith().map(([role]) => role)).toStrictEqual(["dialog", "alertdialog"]);
	yield* page.presses("Leave Home");
	expect([page.open(), page.calls()]).toStrictEqual([[], [["household.leave", { id: "h1" }]]]);
});

usesStory.it("a wrong plan code is said beside the field, and the next one starts empty", [], function* (page) {
	yield* page.presses("Paste plans");
	yield* page.types("Plan code", "nonsense");
	page.serverFails();
	yield* page.presses("Add to library");
	expect(page.fieldError({ label: "Plan code" })).toBe("This is not a plan code.");
	yield* page.presses("Cancel");
	yield* page.presses("Paste plans");
	expect(page.value({ label: "Plan code" })).toBe("");
});

usesStory.it("a filter of a group takes the place of the other, and All clears it", [], function* (page) {
	yield* page.presses("Movies");
	yield* page.presses("Series");
	expect(["Movies", "Series", "All"].flatMap(page.checked)).toStrictEqual([false, true, false]);
	yield* page.presses("All");
	expect(["Movies", "Series", "All"].flatMap(page.checked)).toStrictEqual([false, false, true]);
});

usesStory.it("a block is removed from its sheet", [], function* (page) {
	yield* page.presses("Open the block");
	yield* page.presses("Remove block");
	expect([page.open(), page.told(), page.calls()]).toStrictEqual([[], "closed", [["calendar.unblock", { id: "b1" }]]]);
});

usesStory.it("a rating is saved and its dialog closes", [], function* (page) {
	yield* page.presses("Rate it");
	yield* page.presses("4");
	yield* page.presses("Save rating");
	expect([page.open(), page.calls().map(([name]) => name)]).toStrictEqual([[], ["verdicts.rate"]]);
	expect(page.focused()).toBe("Rate it");
});

usesStory.it("a question that failed stays and says why", [], function* (page) {
	yield* page.presses("Clear entire queue");
	page.serverFails();
	yield* page.presses("Clear queue");
	expect(page.open()).toStrictEqual(["Clear queue?"]);
	expect(page.text()).toContain("Something went wrong. Try again.");
});

usesStory.it("a second press while it runs sends nothing", [], function* (page) {
	yield* page.presses("Clear entire queue");
	page.serverHolds();
	yield* page.presses("Clear queue");
	yield* page.presses("Clear queue");
	yield* page.presses("Cancel");
	expect([page.open(), page.calls()]).toStrictEqual([["Clear queue?"], [["queue.clear", {}]]]);
	yield* page.serverAnswers();
	expect(page.open()).toStrictEqual([]);
});

usesStory.it("the assistant goes on after the question", [], function* (page) {
	yield* page.presses("AI assistant");
	expect(page.checked("AI assistant")).toStrictEqual([false]);
	yield* page.presses("Allow it");
	expect(page.calls()).toStrictEqual([["assistant.allow", {}]]);
});

usesStory.it("what is learned is told after the yes", [], function* (page) {
	yield* page.presses("Herbs");
	expect(page.told()).toBe("");
	yield* page.presses("Learn");
	expect([page.open(), page.told()]).toStrictEqual([[], "learned"]);
});

usesStory.it("picking another changeset closes the menu", [], function* (page) {
	yield* page.presses("Winter items");
	yield* page.presses("Boss fights");
	expect(page.open()).toStrictEqual([]);
	yield* page.presses("Boss fights");
	expect(page.open()).toStrictEqual(["Boss fights"]);
});

usesStory.it("what is picked shows at once, is saved, and goes back when that fails", [], function* (page) {
	function picked() {
		return ["With sound", "Silent", "Off"].flatMap(page.checked);
	}
	page.serverHolds();
	yield* page.presses("Silent");
	expect(picked()).toStrictEqual([false, true, false]);
	page.serverFails();
	yield* page.serverAnswers();
	expect([picked(), page.calls()]).toStrictEqual([[true, false, false], [["phones.choose", { kind: "messages", sound: "silent" }]]]);
});

usesStory.it("a person goes to a page in the phone's menu, and the menu closes", [], function* (page) {
	yield* page.presses("Menu");
	yield* page.presses("Notes");
	expect(page.open()).toStrictEqual([]);
});
