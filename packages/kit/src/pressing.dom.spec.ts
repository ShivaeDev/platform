import { expect } from "vitest";
import { rowsStory } from "#test/rowsStory.ts";

rowsStory.it("buttons of the same name in a list each do their own, also when the list changes below an open question", [], function* (page) {
	expect([page.fieldsOfLabels(), page.twiceUsedIds()]).toStrictEqual([[true, true, true], []]);
	yield* page.presses("Delete", 1);
	expect(page.open()).toStrictEqual(["Delete b?"]);
	yield* page.somebodyElseDrops();
	expect(page.open()).toStrictEqual(["Delete b?"]);
	yield* page.presses("Yes, b");
	expect([page.open(), page.told()]).toStrictEqual([[], "dropped a, dropped b"]);
});

rowsStory.it("what did not work keeps the question open and says so", [], function* (page) {
	yield* page.presses("Delete", 2);
	yield* page.presses("Yes, bad");
	expect([page.open(), page.text("[role=alertdialog] [role=alert]"), page.told()]).toStrictEqual([["Delete bad?"], "It is still here", ""]);
	yield* page.presses("Cancel");
	expect([page.open(), page.focused()]).toStrictEqual([[], "Delete"]);
});

rowsStory.it("a question inside a sheet sends its message after the yes, and the sheet stays", [], function* (page) {
	yield* page.presses("About", 1);
	yield* page.presses("Tell");
	expect([page.open(), page.told()]).toStrictEqual([["About b", "Tell?"], ""]);
	yield* page.presses("Tell");
	expect([page.open(), page.told()]).toStrictEqual([["About b"], "told b"]);
	yield* page.presses("Done");
	expect(page.open()).toStrictEqual([]);
});

rowsStory.it("a switch that asks stays as it was until the yes", [], function* (page) {
	yield* page.presses("Loud");
	expect([page.open(), page.checked("Loud"), page.told()]).toStrictEqual([["Loud?"], [false], ""]);
	yield* page.presses("Be loud");
	expect([page.open(), page.told()]).toStrictEqual([[], "loud true"]);
});

rowsStory.it("a button that is disabled by its own press keeps the focus and does nothing twice", [], function* (page) {
	yield* page.presses("Once");
	yield* page.presses("Once");
	expect(page.focused()).toBe("Once");
});

rowsStory.it("a sheet of one row stays open when the row above it goes", [], function* (page) {
	yield* page.presses("About", 1);
	yield* page.somebodyElseDrops();
	expect(page.open()).toStrictEqual(["About b"]);
});
