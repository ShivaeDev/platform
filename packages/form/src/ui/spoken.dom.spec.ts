import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Details } from "@shivaedev/kit/Details.ts";
import { type Exercise, NewExercise, newExercise } from "#test/apps/exercise.ts";
import { Rating, ratingForm } from "#test/apps/rating.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

forms.it(
	"a wrong value is told when she leaves its field, and a refused save goes to the first one and says how many are left",
	[
		shows((server) => {
			const Form = newExercise(server.command(NewExercise, (input): Exercise => ({ ...input, version: 1 })));
			return (h) => Form(h);
		}),
	],
	function* ({ alerts, focused, leaves, presses, said, types }) {
		yield* types("Rest (seconds, optional)", "5");
		expect(said()).toBe("");
		yield* leaves("Rest (seconds, optional)");
		expect(said()).toBe("Rest: Enter 10 to 600 seconds");

		yield* presses("Save exercise");
		expect(focused()).toBe("Name: Required");
		expect(said()).toBe("Not saved. Name: Required. 1 more to fix.");

		yield* types("Rest (seconds, optional)", "6");
		yield* leaves("Rest (seconds, optional)");
		expect([said(), alerts()]).toStrictEqual(["Rest: Enter 10 to 600 seconds", []]);

		yield* types("Name", "Row");
		yield* types("Rest (seconds, optional)", "60");
		yield* presses("Save exercise");
		expect(said()).toBe("Saved");
	},
);

forms.it(
	"a refused save opens the closed section with the wrong field in it",
	[
		shows((server) => {
			const Form = form(server.saves(Schema.Struct({ name: Schema.NonEmptyString })), (it, { h, save }) => [
				Details(h, "More").children(it.name("Name")),
				save("Save"),
			]);
			return (h) => Form(h, {});
		}),
	],
	function* ({ focused, isSectionOpen, presses }) {
		expect(isSectionOpen()).toBe(false);
		yield* presses("Save");
		expect(isSectionOpen()).toBe(true);
		expect(focused()).toContain("Name: ");
	},
);

const Amounts = Schema.Struct({
	quickAmountsMl: Schema.Array(Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 1 }, { unit: "mL" }))).check(
		Schema.isMinLength(1, { message: "Keep at least one amount" }),
	),
});

forms.it(
	"a list of amounts grows as she types, drops the empty ones, and a wrong one is told on its own box",
	[
		shows((server) => {
			const Form = form(server.saves(Amounts), (goal, { save }) => [goal.quickAmountsMl("Quick amounts"), save("Save")]);
			return (h) => Form(h, { quickAmountsMl: [250, 500] });
		}),
	],
	function* ({ focused, got, presses, said, types }) {
		yield* types("Quick amounts 1", "");
		yield* types("Quick amounts 3", "9000");
		yield* presses("Save");
		expect(focused()).toBe("Quick amounts 3: Enter 1 to 5,000 mL");
		expect(said()).toBe("Not saved. Quick amounts 3: Enter 1 to 5,000 mL.");

		yield* types("Quick amounts 3", "750");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ quickAmountsMl: [500, 750] }]);

		yield* types("Quick amounts 1", "");
		yield* types("Quick amounts 2", "");
		yield* presses("Save");
		expect(focused()).toBe("Quick amounts 1: Keep at least one amount");
	},
);

forms.it(
	"stars that an app draws itself are one named choice with their error on it",
	[
		shows((server) => {
			const Form = ratingForm(server.saves(Rating));
			return (h) => h.div(Form(h, { itemId: "1" }), h.button.children("Not now"));
		}),
	],
	function* ({ got, group, picks, presses, said }) {
		yield* presses("Save rating");
		expect(group("Your rating")).toBe("invalid: Required");
		expect(said()).toBe("Not saved. Your rating: Required.");

		yield* picks("3 stars");
		yield* presses("Not now");
		expect(got()).toStrictEqual([]);

		yield* presses("Save rating");
		expect(got()).toStrictEqual([{ itemId: "1", note: "", stars: 3 }]);
	},
);

const Amount = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 10 }, { unit: "mL" }));
const Bottle = Schema.Struct({
	capacityMl: Amount,
	name: Schema.NonEmptyString,
	servingMl: Amount.pipe(Schema.withConstructorDefault(Effect.succeed(250))),
}).check(Schema.makeFilter(({ capacityMl, servingMl }) => servingMl <= capacityMl || "A serving cannot be more than the bottle holds"));
const Hidden = Schema.Struct({ id: Schema.String.check(Schema.isUUID()), name: Schema.String });

forms.it(
	"a refused save says why, also when the mistake lies between two fields or in one that nobody can see",
	[
		shows((server) => {
			const NewBottle = form(server.saves(Bottle), (bottle, { save }) => [
				bottle.name("Name"),
				bottle.capacityMl("Holds"),
				bottle.servingMl("Serving"),
				save("Save bottle"),
			]);
			const Broken = form(server.saves(Hidden, "people.save"), (row, { save }) => [row.name("Who"), save("Save who")]);
			return (h) => h.div(NewBottle(h), Broken(h, { id: "1" }));
		}),
	],
	function* ({ got, presses, text, types }) {
		yield* types("Name", "Flask");
		yield* types("Holds (mL)", "100");
		yield* presses("Save bottle");
		expect(text()).toContain("A serving cannot be more than the bottle holds");

		yield* presses("Save who");
		expect(text()).toContain("This does not look right");
		expect(got()).toStrictEqual([]);
	},
);

forms.it(
	"a save that takes its time says so and leaves the focus on its button",
	[
		holdsSaves,
		shows((server) => {
			const Form = ratingForm(server.saves(Rating));
			return (h) => Form(h, { itemId: "1", stars: 3 });
		}),
	],
	function* ({ answers, focused, presses, said }) {
		yield* presses("Save rating");
		expect(focused()).toBe("Save rating");
		expect(said()).toBe("Saving…");

		yield* answers();
		expect(said()).toBe("Saved");
	},
);

forms.it(
	"a save that the corner of the page tells is not told a second time by the form",
	[
		shows((server) => {
			const Form = ratingForm(server.saves(Rating));
			return (h) => Form(h, { itemId: "1", says: "Rated", stars: 3 });
		}),
	],
	function* ({ got, presses, said }) {
		yield* presses("Save rating");
		expect([got(), said()]).toStrictEqual([[{ itemId: "1", note: "", stars: 3 }], ""]);
	},
);
