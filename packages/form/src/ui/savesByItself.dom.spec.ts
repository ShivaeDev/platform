import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { coachAccess, Grant } from "#test/apps/access.ts";
import { bakeryPage } from "#test/apps/bakery.ts";
import { forms, holdsSaves, offline, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const off = { body: "off", food: "off", training: "off", water: "off" } as const;
const access = shows((server) => {
	const Form = coachAccess(server.saves(Grant));
	return (h) => Form(h, { coachId: "c", grants: off });
});

function grant(changes: Partial<Record<keyof typeof off, string>>) {
	return { coachId: "c", grants: { ...off, ...changes } };
}

forms.it(
	"every pick on a coach's access is saved, and those made during a save go out together after it",
	[holdsSaves, access],
	function* ({ answers, got, settle, text, within }) {
		function picks(area: string, level: string) {
			return within({ name: area, role: "radiogroup" }).click({ label: level });
		}
		yield* picks("Food", "View");
		yield* picks("Food", "Manage");
		yield* picks("Water", "View");
		yield* settle();
		expect(text()).toContain("Saving…");

		yield* answers();
		yield* answers();

		expect(got()).toStrictEqual([grant({ food: "view" }), grant({ food: "manage", water: "view" })]);
		expect(text()).toContain("Changes save as you make them.");
	},
);

forms.it(
	"an access that could not be saved says so, and goes out when she tries again",
	[offline, access],
	function* ({ comesBack, got, presses, settle, text, within }) {
		yield* within({ name: "Food", role: "radiogroup" }).click({ label: "View" });
		yield* settle();
		expect(text()).toContain("Not saved.");
		expect(text()).not.toContain("Changes save as you make them.");

		yield* comesBack();
		yield* presses("Try again");

		expect(got().at(-1)).toStrictEqual(grant({ food: "view" }));
		expect(text()).toContain("Changes save as you make them.");
	},
);

const Water = Schema.Struct({ id: Schema.Number, ml: Schema.Int, mood: Schema.Literals(["good", "bad"]), note: Schema.String });

const water = shows((server) => {
	const Form = form(server.saves(Water), (day, { autosave, h, set }) => [
		day.note("Note"),
		day.ml("Amount"),
		Button(h, "A glass").on("click", set({ ml: 250 })),
		day.mood("Mood", { bad: "Bad", good: "Good" }),
		autosave("Saves by itself"),
	]);
	return (h) => Form(h, { id: 1, ml: 100, mood: "good", note: "" });
});

forms.it("a text is saved once when she is done with it, and not before", [water], function* ({ got, text, types, writes }) {
	yield* writes("Note (optional)", "Cold");
	expect(got()).toStrictEqual([]);
	expect(text()).toContain("Not saved yet");

	yield* types("Note (optional)", "Cold");
	yield* types("Note (optional)", "Cold");

	expect(got()).toStrictEqual([{ id: 1, ml: 100, mood: "good", note: "Cold" }]);
});

forms.it(
	"a pick beside a wrong amount is not saved and says why, and both go out once the amount is right",
	[water],
	function* ({ got, picks, presses, text, types }) {
		yield* types("Amount", "x");
		yield* picks("Bad");
		expect(got()).toStrictEqual([]);
		expect(text()).toContain("Enter a number");

		yield* presses("A glass");

		expect(got()).toStrictEqual([{ id: 1, ml: 250, mood: "bad", note: "" }]);
	},
);

forms.it(
	"a coach's note on the same workout is not replaced by what she types, and hers goes out when she keeps it",
	[
		shows((server) => {
			const Form = form(server.saves(Water), (day, { autosave }) => [day.note("Note"), day.ml("Amount"), autosave("Saves by itself")]);
			return (h, turn) => Form(h, { id: 1, ml: 100, mood: "good", note: turn === 0 ? "" : "Slower" });
		}),
	],
	function* ({ got, presses, text, turns, types, writes }) {
		yield* writes("Note (optional)", "Cold");
		yield* turns();
		yield* types("Note (optional)", "Cold");
		expect(got()).toStrictEqual([]);
		expect(text()).toContain("Note, theirs\nSlower");

		yield* presses("Keep mine");
		expect(got()).toStrictEqual([{ id: 1, ml: 100, mood: "good", note: "Cold" }]);
	},
);

forms.it(
	"a form saved what she wrote by itself, the page points elsewhere, and her next letter stays in her field",
	[bakeryPage({ byItself: true }, { byItself: true, startAt: "needs.salt", title: "Rolls" })],
	function* ({ got, inHand, timePasses, turns, types }) {
		yield* types("Title (optional)", "Rolls");
		yield* timePasses("5 seconds");
		expect(got()).toMatchObject([{ title: "Rolls" }]);
		yield* turns();
		expect(inHand()).toBe("Title (optional): Rolls");
	},
);
