import { Schema } from "effect";
import { expect } from "vitest";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { Id } from "#test/apps/studio.ts";
import { Entry, offline as noConnection, SQUATS, savesItself, workoutEntry } from "#test/apps/workoutEntry.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const TITLE = "Title (optional)";

const unseen = workoutEntry(undefined, "Squat");
forms.it("what a choice would follow to isn't sent before she can see it", [unseen.page], function* ({ got, picked, picks, presses, settle, text }) {
	yield* presses("Save");
	expect(got()).toMatchObject([{ exercise: null, muscle: null }]);

	yield* picks("Legs");
	yield* presses("Save");
	expect(got()).toMatchObject([{ exercise: null, muscle: null }]);
	expect(text()).toContain("The choices are not there yet");

	unseen.live.answers("legs", "Lunge", "Squat");
	yield* settle();
	expect(picked()).toStrictEqual(["Legs", "Squat"]);
	yield* presses("Save");
	expect(got()).toMatchObject([{}, { exercise: "Squat", muscle: "legs" }]);
});

const overtaken = workoutEntry(SQUATS);
forms.it(
	"her exercise for the legs isn't saved for the back, also when the legs are answered last",
	[overtaken.page],
	function* ({ got, group, picks, presses, settle }) {
		yield* picks("Back");
		overtaken.live.answers("back", "Row");
		yield* settle();
		yield* presses("Save");
		overtaken.live.answers("legs", "Squat");
		yield* settle();
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(group("Exercise")).toContain("Pick again");
	},
);

const archived = workoutEntry(SQUATS);
forms.it(
	"an exercise that nobody offers any more stays with its muscle, and goes with another one",
	[archived.page],
	function* ({ got, group, picks, presses, settle, types }) {
		archived.live.answers("legs", "Lunge");
		archived.live.answers("back", "Row");
		yield* settle();
		yield* types(TITLE, "B");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...SQUATS, title: "B" }]);

		yield* picks("Back");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...SQUATS, title: "B" }]);
		expect(group("Exercise")).toContain("Pick again");
	},
);

const deleted = workoutEntry();
forms.it(
	"when somebody deletes what she picked nothing looks picked, and she may say none instead, also after a reload",
	[deleted.page],
	function* ({ got, picked, picks, presses, reloads, settle }) {
		yield* picks("Legs");
		deleted.live.answers("legs", "Lunge", "Squat");
		yield* settle();
		yield* picks("Squat");
		deleted.live.answers("legs", "Lunge");
		yield* settle();
		expect(picked()).toStrictEqual(["Legs"]);

		yield* reloads();
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		yield* picks("None");
		yield* presses("Save");
		expect(got()).toMatchObject([{ exercise: null, muscle: "legs" }]);
	},
);

const offline = workoutEntry();
forms.it(
	"a pick outlives a reload without a connection and goes out once its choices can be read",
	[offline.page],
	function* ({ got, picks, presses, reloads, settle }) {
		yield* picks("Legs");
		offline.live.answers("legs", "Squat");
		yield* settle();
		yield* picks("Squat");
		offline.live.fails("legs", noConnection);
		yield* reloads();
		yield* presses("Save");
		expect(got()).toStrictEqual([]);

		offline.live.answers("legs", "Squat");
		yield* settle();
		yield* presses("Save");
		expect(got()).toMatchObject([{ exercise: "Squat", muscle: "legs" }]);
	},
);

const during = workoutEntry(SQUATS);
forms.it(
	"a muscle that she changes during a save waits for its exercises",
	[holdsSaves, during.page],
	function* ({ answers, got, picks, presses, settle }) {
		during.live.answers("legs", "Lunge", "Squat");
		yield* settle();
		yield* picks("Lunge");
		yield* presses("Save");
		yield* picks("Back");
		yield* presses("Save");
		yield* answers();
		expect(got()).toStrictEqual([{ ...SQUATS, exercise: "Lunge" }]);
	},
);

const alone = savesItself(SQUATS);
forms.it(
	"a form that saves by itself never pairs the new muscle with an exercise of the old one",
	[alone.page],
	function* ({ alerts, got, picks, settle, text }) {
		alone.live.answers("legs", "Squat");
		yield* settle();
		yield* picks("Back");
		expect(got()).toStrictEqual([]);
		expect(alerts()).toStrictEqual([]);
		expect(text()).not.toContain("not there yet");

		alone.live.answers("back", "Row");
		yield* settle();
		expect(got()).toStrictEqual([]);
		expect(text()).toContain("Pick again");
		yield* picks("Row");
		expect(got()).toStrictEqual([{ ...SQUATS, exercise: "Row", muscle: "back" }]);
	},
);

const both = savesItself({ ...SQUATS, exercise: "Deadlift" });
forms.it(
	"a form that saves by itself sends her change once the choices that it waited for are there",
	[both.page],
	function* ({ got, picks, settle, text }) {
		both.live.answers("legs", "Deadlift");
		yield* settle();
		yield* picks("Back");
		expect(text()).toContain("Not saved yet");
		both.live.answers("back", "Deadlift", "Row");
		yield* settle();
		expect(got()).toStrictEqual([{ ...SQUATS, exercise: "Deadlift", muscle: "back" }]);
	},
);

const Needed = Schema.Struct({ exercise: Schema.String.check(Schema.isNonEmpty()), id: Id, muscle: Entry.fields.muscle });
const hidden = liveChoices();
const needed = shows((server) => {
	const Form = form(server.saves(Needed), (each, { save }) => [
		each.muscle("Muscle", { null: "Any" }),
		each.exercise(
			"Exercise",
			from(each.muscle.value && hidden.of(each.muscle.value), (all) => all.map((name) => [name, name])),
		),
		save(),
	]);
	return (h) => Form(h);
});
forms.it("what is missing in a field that isn't there yet is told by its name", [needed], function* ({ presses, text }) {
	yield* presses("Save");
	expect(text()).toContain("Save\nExercise: Required");
});

const Trip = Schema.Struct({
	how: Schema.Union([
		Schema.Struct({ kind: Schema.Literal("walk") }),
		Schema.Struct({ bike: Schema.Trim.check(Schema.isNonEmpty()), kind: Schema.Literal("ride") }),
	]),
	id: Schema.String,
	name: Schema.String,
});
const trip = shows((server) => {
	const Form = form(server.saves(Trip), (each, { save }) => [
		each.name("Name"),
		each.how("How", { ride: ["Ride", (ride) => [ride.bike("Bike", { follows: `${each.name.value ?? ""} ` })]] }),
		save(),
	]);
	return (h) => Form(h, { how: { kind: "walk" }, id: "1", name: "Ada" });
});
forms.it("in another case of a record a value follows as if she had typed it", [trip], function* ({ got, picks, presses }) {
	yield* picks("Ride");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ how: { bike: "Ada", kind: "ride" }, id: "1", name: "Ada" }]);
});
