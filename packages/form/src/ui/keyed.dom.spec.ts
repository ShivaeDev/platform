import { expect } from "vitest";
import { club, clubPage, cluesPage, weekendPage } from "#test/apps/keyed.ts";
import { forms } from "#test/page/formStory.ts";

forms.it(
	"each value of a table is asked for as it would be alone, with its key as the label",
	[clubPage],
	function* ({ got, presses, text, within }) {
		expect(text().split("Once a day")).toStrictEqual([expect.stringContaining("Mails"), expect.stringContaining("Rights")]);
		yield* within({ name: "Mails", role: "group" }).click({ label: "Ada" });
		yield* within({ name: "Ada", role: "radiogroup" }).click({ label: "Nothing" });
		yield* within({ name: "Words (optional)", role: "group" }).enter({ label: "English" }, "");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ ...club, mails: { a: false, gone: true }, rights: { a: "none", b: "read" }, words: { de: "Hallo", en: "" } }]);
	},
);

forms.it("a list for each key gets another line, and a table for each key another thing", [clubPage], function* ({ got, presses, within }) {
	const tuesday = within({ name: "Visits", role: "group" }).within({ name: "Tuesday", role: "group" });
	yield* tuesday.click({ name: "Add visit", role: "button" });
	yield* tuesday.enter({ label: "From" }, "3");
	yield* tuesday.enter({ label: "To" }, "4");
	const ada = within({ name: "Stock", role: "group" }).within({ name: "Ada", role: "group" });
	yield* ada.click({ name: "Add thing", role: "button" });
	yield* ada.within({ name: "Thing 2", role: "group" }).click({ label: "Desk" });
	yield* ada.within({ name: "Thing 2", role: "group" }).enter({ label: "Pieces" }, "4");
	yield* presses("Save");

	expect(got()).toStrictEqual([{ ...club, stock: { a: { chair: 1, desk: 4 } }, visits: { ...club.visits, tue: [{ closes: 4, opens: 3 }] } }]);
});

forms.it("a table in each row of a list starts empty in a new row", [clubPage], function* ({ got, inRow, presses }) {
	yield* inRow("Room 1").types("Bo", "3");
	yield* inRow("Room 1").types("Monday", "Closed");
	yield* presses("Add room");
	yield* presses("Save");

	expect(got()).toStrictEqual([
		{
			...club,
			rooms: [
				{ keys: { b: 3 }, signs: { mon: "Closed", tue: "Shut" } },
				{ keys: {}, signs: { mon: "", tue: "" } },
			],
		},
	]);
});

forms.it("what the schema says of the whole table stands at the table", [weekendPage], function* ({ picks, presses, said, text }) {
	yield* picks("Monday");
	yield* presses("Save");

	expect(said()).toBe("Hours: Open on one day at least.");
	expect(text()).toContain("Tuesday\nOpen on one day at least\nSave");
});

forms.it("an answer that is called hint is an answer", [cluesPage], function* ({ got, presses, within }) {
	yield* within({ name: "Ada", role: "radiogroup" }).click({ label: "A hint" });
	yield* presses("Save");

	expect(got()).toStrictEqual([{ may: { a: "hint" } }]);
});
