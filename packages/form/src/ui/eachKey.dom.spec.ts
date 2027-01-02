import { expect } from "vitest";
import { everyKind, everyKindPage } from "#test/apps/everyKindPage.ts";
import { forms } from "#test/page/formStory.ts";

forms.it("each key of every kind of value", [everyKindPage], function* ({ got, presses, text, within }) {
	for (const name of ["cases", "dates", "flags", "maybes", "nums", "picks", "players", "tables", "texts", "trims"]) {
		expect(text().split(`H ${name}`)).toStrictEqual([expect.any(String), expect.any(String)]);
	}
	yield* within({ name: "Flags", role: "group" }).click({ label: "Ada" });
	yield* within({ name: "Nums (optional)", role: "group" }).enter({ label: "N two" }, "7");
	yield* within({ name: "Players (optional)", role: "group" }).enter({ label: "Two" }, "8");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...everyKind, flags: { a: true }, nums: { 2: 7 }, players: { "p-2": 8 } }]);
});
