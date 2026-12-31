import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Html } from "effect/ui/html";
import { Locator, TestHost } from "effect/ui/testing";
import { type Exercise, NewExercise, newExercise } from "#effectui/form/exercises.ts";
import { Plate, plateForm } from "#effectui/form/plate.ts";
import { form } from "#effectui/form/form.ts";
import { button, label, opened, radio, saving } from "#effectui/form/opened.ts";
import { Bottle, bottleForm, goalForm, NewBottle, Settings, type Water } from "#effectui/form/water.ts";

const ID = "7b0f4f0e-7a55-4a3e-9a58-0f1c8f1f3c11";
const played = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));

function water() {
	const add = saving(NewBottle, (input) => ({ ...input, deleted: false, openedAt: null, remainingMl: null, version: 0 }));
	const change = saving(Bottle, (input) => ({ ...input, version: input.version + 1 }));
	const configure = saving(Settings, (input) => input);
	const commands: Water = { addBottle: add.command, changeBottle: change.command, configure: configure.command };
	return { added: add.saved, changed: change.saved, commands, configured: configure.saved };
}

it.effect("an exercise saves what the schema says, and the next one gets a new id", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(NewExercise, (input): Exercise => ({ ...input, version: 1 }));
			const Form = newExercise(command);
			const play = yield* opened((h) => Form(h, {}));
			yield* play.type(label("Rest (seconds, optional)"), "5");
			yield* play.click(button("Save exercise"));
			yield* play.expect(Locator.text("Enter 10 to 600 seconds")).toExist();
			yield* play.type(label("Name"), " Row ");
			yield* play.type(label("Rest (seconds, optional)"), "90");
			yield* play.click(radio("Time"));
			yield* play.click(label("Per side"));
			yield* play.click(button("Save exercise"));
			yield* play.expect(label("Name")).toHaveValue("");
			yield* play.type(label("Name"), "Squat");
			yield* play.click(button("Save exercise"));
			expect(saved).toMatchObject([
				{ catalogSlug: null, load: "external", name: "Row", perSide: true, restSeconds: 90, tracks: "time" },
				{ catalogSlug: null, load: "external", name: "Squat", perSide: false, restSeconds: null, tracks: "weight_reps" },
			]);
			expect(new Set(saved.map(({ id }) => id)).size).toBe(2);
		}),
	),
);

it.effect("the water goal opens with the row, grows its list and drops blanks", () =>
	played(
		Effect.gen(function* () {
			const { commands, configured } = water();
			const Goal = goalForm(commands);
			const play = yield* opened((h) => Goal(h, { props: { goalMaxMl: 3000, goalMl: 2000, quickAmountsMl: [250, 500] } }));
			yield* play.expect(label("Quick amounts 2")).toHaveValue("500");
			yield* play.type(label("Quick amounts 3"), "750");
			yield* play.type(label("Quick amounts 1"), "");
			yield* play.type(label("Water to (mL)"), "1000");
			yield* play.click(button("Save"));
			yield* play.expect(Locator.text("Must be at least the lower number")).toExist();
			yield* play.type(label("Water to (mL)"), "2500");
			yield* play.click(button("Save"));
			expect(configured).toEqual([{ goalMaxMl: 2500, goalMl: 2000, quickAmountsMl: [500, 750] }]);
			yield* play.expect(label("Water to (mL)")).toHaveValue("2500");
		}),
	),
);

it.effect("one bottle form adds without a row and changes with one", () =>
	played(
		Effect.gen(function* () {
			const { added, changed, commands } = water();
			const Form = bottleForm(commands);
			const before = {
				capacityMl: 1000,
				deleted: false,
				id: ID,
				name: "Teapot",
				openedAt: new Date(0),
				remainingMl: 800,
				servingMl: 200,
				version: 3,
			};
			const fresh = yield* opened((h) => Form(h, { props: { before: null } }));
			yield* fresh.type(label("Name"), "Flask");
			yield* fresh.type(label("Holds (mL)"), "100");
			yield* fresh.click(button("Save bottle"));
			yield* fresh.expect(Locator.text("A serving cannot be more than the bottle holds")).toExist();
			yield* fresh.type(label("Serving (mL)"), "50");
			yield* fresh.click(button("Save bottle"));
			expect(added).toMatchObject([{ capacityMl: 100, name: "Flask", servingMl: 50 }]);
			const edit = yield* opened((h) => Form(h, { props: { ...before, before } }));
			yield* edit.type(label("Holds (mL)"), "500");
			yield* edit.click(button("Save bottle"));
			expect(changed).toEqual([{ ...before, capacityMl: 500, remainingMl: 500 }]);
		}),
	),
);

const Odd = Schema.Struct({
	hidden: Schema.String.check(Schema.isUUID()),
	mood: Schema.NullOr(Schema.Literals(["good", "bad"])),
	note: Schema.optionalKey(Schema.String.check(Schema.isMinLength(1))),
	stars: Schema.Literals([1, 2, 3]),
});

it.effect("a refused save always says why, and every kind of literal is a choice", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Odd, (input) => input);
			const Form = form(command, (odd, { save }) => [
				odd.mood("Mood", { bad: "Bad", good: "Good", null: "Not said" }),
				odd.note("Note"),
				odd.stars("Stars", { 1: "One", 2: "Two", 3: "Three" }),
				save("Save"),
			]);
			const wrong = yield* opened((h) => Form(h, { props: { hidden: "1" } }));
			yield* wrong.click(radio("Two"));
			yield* wrong.click(button("Save"));
			yield* wrong.expect(Locator.text("This does not look right")).toExist();
			const right = yield* opened((h) => Form(h, { props: { hidden: ID } }));
			yield* right.click(radio("Two"));
			yield* right.click(radio("Good"));
			yield* right.click(radio("Not said"));
			yield* right.click(button("Save"));
			expect(saved).toEqual([{ hidden: ID, mood: null, stars: 2 }]);
		}),
	),
);

const NoteLike = Schema.Struct({ id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Number });

it.effect("a newer row replaces what was not typed over, and is the version a save sends", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(NoteLike, (input) => input);
			const Form = form(command, (note, { dirty, hint, save }) => [note.title("Title"), save("Save"), hint(dirty ? "Unsaved" : "Saved")]);
			const Host = Html.component({ message: Schema.Literal("next"), model: Schema.Number, name: "Host" }).make({
				init: () => 1,
				update: ($) => $.model + 1,
				view: (h, version) => {
					const props = { id: 1, title: `v${version}`, version };
					return h.div(Form(h, { props, slots: { end: h.button.on("click", "next").children("Next") } }));
				},
			});
			const play = yield* opened((h) => Host(h, {}));
			yield* play.click(button("Next"));
			yield* play.expect(label("Title")).toHaveValue("v2");
			yield* play.expect(Locator.text("Saved")).toExist();
			yield* play.type(label("Title"), "mine");
			yield* play.click(button("Next"));
			yield* play.expect(label("Title")).toHaveValue("mine");
			yield* play.expect(Locator.text("Unsaved")).toExist();
			yield* play.click(button("Save"));
			expect(saved).toEqual([{ id: 1, title: "mine", version: 3 }]);
			yield* play.expect(Locator.text("Saved")).toExist();
			yield* play.expect(label("Title")).toHaveValue("mine");
		}),
	),
);

it.effect("one choice on a plate decides which fields are asked, and only those are sent", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Plate, (input) => input);
			const Form = plateForm(command);
			const loggedAt = new Date(0);
			const play = yield* opened((h) => Form(h, { props: { loggedAt } }));
			yield* play.click(radio("Weight"));
			yield* play.type(label("Weight (g)"), "many");
			yield* play.click(radio("Share"));
			yield* play.click(radio("Half"));
			yield* play.click(button("Log plate"));
			yield* play.expect(Locator.text("Pick a day")).toExist();
			yield* play.type(label("Day"), "2026-12-31");
			yield* play.type(label("Note (optional)"), "Good");
			yield* play.click(button("Log plate"));
			expect(saved).toMatchObject([{ day: "2026-12-31", loggedAt, note: "Good", serving: { kind: "share", share: 0.5 } }]);
		}),
	),
);

class Taken extends Schema.TaggedError<Taken>()("Taken", { field: Schema.String, message: Schema.String }) {}

it.effect("a refusal that names a field stands beside it until that field changes", () =>
	played(
		Effect.gen(function* () {
			const Form = form(
				{
					name: "taken",
					payload: Schema.Struct({ email: Schema.NonEmptyString, name: Schema.NonEmptyString }),
					run: () => Effect.fail(new Taken({ field: "email", message: "Already invited" })),
				},
				(person, { save }) => [person.email("Email"), person.name("Name"), save("Invite")],
			);
			const play = yield* opened((h) => Form(h, {}));
			yield* play.type(label("Email"), "a@b.test");
			yield* play.type(label("Name"), "Ada");
			yield* play.click(button("Invite"));
			yield* play.expect(label("Email")).toHaveAttribute("aria-invalid", "true");
			yield* play.expect(label("Name")).toHaveAttribute("aria-invalid", "false");
			yield* play.type(label("Email"), "c@d.test");
			yield* play.expect(label("Email")).toHaveAttribute("aria-invalid", "false");
		}),
	),
);
