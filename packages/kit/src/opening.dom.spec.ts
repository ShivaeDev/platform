import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesStory } from "#test/notesStory.ts";

const DIALOG = ["dialog", "Rename the note", "Everybody sees it"];
const NEW = ["dialog", "New note", ""];
const LISTS = ["dialog", "Every list", ""];
const CONFIRM = ["alertdialog", "Delete the note?", "Nobody can bring it back"];
const MENU = ["menu", "More", ""];

for (const close of ["back in the browser", "back in the installed app", "Escape"] as const) {
	notesStory.it(`${close} closes whatever is open, and the focus returns to the button that opened it`, [], function* (page) {
		const closes = {
			"back in the browser": page.goesBack(),
			"back in the installed app": page.goesBackInstalled(),
			Escape: page.types("Escape"),
		}[close];
		for (const [opener, item, opened, first] of [
			["New", undefined, NEW, "Title"],
			["Lists", undefined, LISTS, "Work"],
			["More", undefined, MENU, "Rename"],
			["More", "Rename", DIALOG, "Title"],
			["More", "Delete", CONFIRM, "Cancel"],
		] as const) {
			yield* page.presses(opener);
			if (item !== undefined) {
				yield* page.presses(item, "menuitem");
			}
			expect([page.open(), page.focused()]).toStrictEqual([[opened], first]);

			yield* closes;
			expect([page.open(), page.focused()]).toStrictEqual([[], opener]);
		}
	});
}

notesStory.it("on a phone the keyboard stays away until the person picks a field", [], function* ({ focused, holdsPhone, presses }) {
	yield* holdsPhone();
	yield* presses("New");
	expect(focused()).toBe("New note");
});

notesStory.it("back leaves the page once nothing is open", [], function* ({ goesBack, presses }) {
	yield* presses("Lists");
	yield* outcomes([
		["the first time", goesBack, "stays"],
		["the second time", goesBack, "leaves the page"],
	]);
});

notesStory.it("while a note is saved, nothing closes its dialog", [], function* ({ ariaOf, goesBack, open, presses, types }) {
	yield* presses("More");
	yield* presses("Rename", "menuitem");
	yield* presses("Save");
	expect(ariaOf("Close", "aria-disabled")).toBe("true");

	yield* types("Escape");
	yield* presses("Close");
	yield* goesBack();
	expect(open()).toStrictEqual([DIALOG]);
});

notesStory.it("only the confirming button does what cannot be undone", [], function* ({ open, presses, text }) {
	yield* presses("More");
	yield* presses("Delete", "menuitem");
	yield* presses("Cancel");
	expect([open(), text("h1")]).toStrictEqual([[], "Milk"]);

	yield* presses("More");
	yield* presses("Delete", "menuitem");
	yield* presses("Delete it");
	expect([open(), text("h1")]).toStrictEqual([[], "No note"]);
});

notesStory.it("the arrow keys walk through a menu, and it says what is switched on", [], function* ({ ariaOf, focused, open, presses, types }) {
	yield* presses("More");
	yield* types("ArrowDown");
	expect([focused(), ariaOf("Pinned", "aria-checked")]).toStrictEqual(["Pinned", "false"]);

	yield* presses("Pinned", "menuitemcheckbox");
	expect(open()).toStrictEqual([MENU]);
	expect(ariaOf("Pinned", "aria-checked")).toBe("true");
	yield* types("End");
	expect(focused()).toBe("Delete");
	yield* types("ArrowDown");
	expect(focused()).toBe("Rename");
});

notesStory.it("the arrow keys walk through the tabs, and only the picked one is drawn", [], function* ({ focused, presses, text, types }) {
	yield* presses("Mine", "tab");
	yield* types("ArrowRight");
	expect([focused(), text("[role=tabpanel]")]).toStrictEqual(["Shared", "From others"]);
	yield* types("ArrowRight");
	expect([focused(), text("[role=tabpanel]")]).toStrictEqual(["Mine", "Only yours"]);
});
