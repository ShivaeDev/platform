import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { coachAccess, Grant } from "#test/apps/access.ts";
import { type Exercise, NewExercise, newExercise } from "#test/apps/exercise.ts";
import { Serving } from "#test/apps/plate.ts";
import { Rating } from "#test/apps/rating.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const off = { body: "off", food: "off", training: "off", water: "off" } as const;

// The page has the record of the first save only once the second one is on its way.
const access = shows((server) => {
	const Form = coachAccess(server.saves(Grant));
	return (h, turn) => Form(h, { coachId: "c", grants: turn === 0 ? off : { ...off, food: "view" } });
});

forms.it(
	"of three quick taps on a coach's access none is taken back, though the page learns of the first one late",
	[holdsSaves, access],
	function* ({ answers, got, settle, turns, within }) {
		const gives = Effect.fnUntraced(function* (area: string) {
			yield* within({ name: area, role: "radiogroup" }).click({ label: "View" });
			yield* settle();
		});
		yield* gives("Food");
		yield* answers();
		yield* gives("Training");
		yield* turns();
		yield* gives("Water");
		yield* answers();
		yield* answers();

		expect(got().at(-1)).toStrictEqual({ coachId: "c", grants: { ...off, food: "view", training: "view", water: "view" } });
	},
);

forms.it(
	"a tap right after a save builds on it, though the page does not have its record yet",
	[holdsSaves, access],
	function* ({ answers, got, settle, turns, within }) {
		const gives = Effect.fnUntraced(function* (area: string) {
			yield* within({ name: area, role: "radiogroup" }).click({ label: "View" });
			yield* settle();
		});
		yield* gives("Food");
		yield* answers();
		yield* gives("Training");
		yield* turns();
		yield* answers();
		yield* gives("Water");
		yield* answers();

		expect(got().at(-1)).toStrictEqual({ coachId: "c", grants: { ...off, food: "view", training: "view", water: "view" } });
	},
);

forms.it(
	"a name that she corrects during the slow save of a new exercise does not add a second exercise without her other answers",
	[
		holdsSaves,
		shows((server) => {
			const Form = newExercise(server.command(NewExercise, (input): Exercise => ({ ...input, version: 1 })));
			return (h) => Form(h);
		}),
	],
	function* ({ answers, got, picks, presses, types }) {
		yield* types("Name", "Rwo");
		yield* picks("Time");
		yield* types("Rest (seconds, optional)", "90");
		yield* presses("Save exercise");
		yield* types("Name", "Row");
		yield* presses("Save exercise");

		yield* answers();

		expect(got()).toMatchObject([{ name: "Rwo", restSeconds: 90, tracks: "time" }]);
	},
);

const Plate = Schema.Struct({ note: Schema.String, serving: Serving });

forms.it(
	"the weight that she changes during the save of a new plate is still on the screen after it",
	[
		holdsSaves,
		shows((server) => {
			const Form = form(server.saves(Plate), (plate, { save }) => [
				plate.serving("By", {
					grams: ["Weight", ({ grams }) => grams("Weight")],
					portions: ["Portions", ({ portions }) => portions("Portions")],
					share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 0.25: "A quarter", 1: "All" })],
				}),
				plate.note("Note"),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ answers, picks, presses, types, value }) {
		yield* picks("Weight");
		yield* types("Weight (g)", "10");
		yield* presses("Save");
		yield* types("Weight (g)", "100");

		yield* answers();

		expect(value({ label: "Weight (g)" })).toBe("100");
	},
);

const Day = Schema.Struct({
	born: Schema.NullOr(Schema.String.annotate({ format: "date" })),
	id: Schema.Number,
	ml: Schema.Int,
	note: Schema.String,
});

// Moving on leaves the page.
const day = shows((server) => {
	const Form = form(server.saves(Day), (row, { autosave }) => [row.ml("Amount"), row.born("Born"), row.note("Note"), autosave()]);
	return (h, turn) => h.div(turn === 0 && Form(h, { born: "2000-01-01", id: 1, ml: 5, note: "" }));
});

forms.it(
	"an amount that is wrong does not pull the focus out of the text she writes next, where every field saves by itself",
	[day],
	function* ({ focused, types }) {
		yield* types("Amount", "x");
		yield* types("Note (optional)", "Legs");

		expect(focused()).not.toContain("Amount");
	},
);

forms.it(
	"a date that she left half typed is not saved as no date when she leaves the page",
	[day],
	function* ({ got, halfTypes, text, turns, types }) {
		yield* halfTypes("Born (optional)");
		yield* types("Note (optional)", "Legs");
		expect(text()).toContain("Finish the date");

		yield* turns();

		expect(got()).toStrictEqual([]);
	},
);

const Space = Schema.Struct({
	days: Schema.Array(Schema.Literals([0, 1, 2])),
	id: Schema.Number,
	kinds: Schema.Array(Schema.Literals(["eat", "shop"])),
	stars: Schema.Literals([1, 2, 3]),
});
const space = shows((server) => {
	const Form = form(server.saves(Space), (row, { save }) => [
		row.kinds.draw("Kinds", ({ h, set }) => Button(h, "No kinds").on("click", set(null))),
		row.days.draw("Days", ({ h, set }) =>
			Button(h, "Tuesday too").on(
				"click",
				set((now) => [...now, "2"]),
			),
		),
		row.stars.draw("Stars", ({ h, set }) => Button(h, "No stars").on("click", set(null))),
		save("Save"),
	]);
	return (h) => Form(h, { days: [1], id: 1, kinds: ["eat"], stars: 1 });
});

forms.it("a picker of the app empties several picks, and adds to picks that are numbers", [space], function* ({ got, presses }) {
	yield* presses("No kinds");
	yield* presses("Tuesday too");
	yield* presses("Save");

	expect(got()).toStrictEqual([{ days: [1, 2], id: 1, kinds: [], stars: 1 }]);
});

forms.it("a choice that a picker of the app has emptied asks for one in words", [space], function* ({ presses, said }) {
	yield* presses("No stars");
	yield* presses("Save");

	expect(said()).toBe("Not saved. Stars: Pick one.");
});

forms.it(
	"stars that the record does not have yet stay once they are saved, so the note after them is saved as well",
	[
		shows((server) => {
			const Form = form(server.saves(Rating), (rating, { autosave }) => [
				rating.stars(
					"Stars",
					[1, 2, 3].map((each) => [each, `${each}`]),
				),
				rating.note("Note"),
				autosave(),
			]);
			return (h) => Form(h, { itemId: "1", note: "", stars: undefined });
		}),
	],
	function* ({ got, picks, types }) {
		yield* picks("2");
		yield* types("Note (optional)", "Good");

		expect(got()).toStrictEqual([
			{ itemId: "1", note: "", stars: 2 },
			{ itemId: "1", note: "Good", stars: 2 },
		]);
	},
);
