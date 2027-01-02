import { Schema } from "effect";
import { expect } from "vitest";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { ClientId, Id, studioForm } from "#test/apps/studio.ts";
import { offline, SQUATS, workoutEntry } from "#test/apps/workoutEntry.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const TITLE = "Title (optional)";

const begun = workoutEntry();
forms.it("a pick whose question is gone isn't sent", [begun.page], function* ({ got, picks, presses, settle }) {
	yield* picks("Legs");
	begun.live.answers("legs", "Squat");
	yield* settle();
	yield* picks("Squat");
	yield* picks("Any");
	yield* presses("Save");
	expect(got()).toMatchObject([{ exercise: null, muscle: null }]);
});

const late = workoutEntry();
forms.it(
	"a pick waits for the choices of its new question, and an answer to the old one is never offered",
	[late.page],
	function* ({ got, group, picks, presses, settle, text }) {
		yield* picks("Legs");
		late.live.answers("legs", "Squat");
		yield* settle();
		yield* picks("Squat");
		yield* picks("Back");
		expect(text()).not.toContain("Squat");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(text()).toContain("Exercise: The choices are not there yet");
		late.live.answers("back", "Row");
		yield* settle();
		expect(group("Exercise")).toContain("Pick again");
	},
);

const seen = workoutEntry();
forms.it("choices that she has seen before stand at once, and each question is asked once", [seen.page], function* ({ got, picks, presses }) {
	seen.live.answers("legs", "Lunge", "Squat");
	seen.live.answers("back", "Row");
	yield* picks("Legs");
	yield* picks("Lunge");
	yield* picks("Back");
	yield* picks("Row");
	yield* picks("Legs");
	yield* picks("Squat");
	yield* presses("Save");
	expect(got()).toMatchObject([{ exercise: "Squat", muscle: "legs" }]);
	expect(seen.live.asked()).toStrictEqual(["legs", "back"]);
});

const kept = workoutEntry(SQUATS);
forms.it("what a record holds is saved while its choices load and when they can't be read", [kept.page], function* ({ got, presses, settle, types }) {
	yield* types(TITLE, "B");
	yield* presses("Save");
	kept.live.fails("legs", offline);
	yield* settle();
	yield* types(TITLE, "C");
	yield* presses("Save");
	expect(got()).toStrictEqual([
		{ ...SQUATS, title: "B" },
		{ ...SQUATS, title: "C" },
	]);
});

const changed = workoutEntry(SQUATS);
forms.it("what a record holds waits too once the question is another", [changed.page], function* ({ got, picks, presses }) {
	yield* picks("Back");
	yield* presses("Save");
	expect(got()).toStrictEqual([]);
});

const towns = liveChoices();
const Trip = Schema.Struct({ search: Schema.String, town: Schema.NullOr(Schema.String) });
const trip = shows((server) => {
	const Form = form(server.saves(Trip), (each, { save }) => [
		each.search("Search"),
		each.town(
			"Town",
			from(each.search.value && towns.of(each.search.value), (names) => names.map((name) => [name, name])),
		),
		save(),
	]);
	return (h) => Form(h);
});
forms.it("a question that the form no longer asks is let go once the newer one is answered", [trip], function* ({ text, types }) {
	yield* types("Search (optional)", "o");
	yield* types("Search (optional)", "os");
	towns.answers("os", "Oslo");
	yield* towns.letsGo("o");
	expect(text()).toContain("Oslo");
});

const Many = Schema.Struct({ clientIds: Schema.Array(ClientId), id: Id, referredBy: Schema.NullOr(ClientId), second: Schema.optionalKey(ClientId) });
const everyShape = shows((server) => {
	const Form = studioForm(server.saves(Many));
	return (h) => Form(h);
});
forms.it("one way to pick a client serves one, none, maybe one and several", [everyShape], function* ({ got, presses, text }) {
	expect(text()).toBe("Client\nAdaBea\nReferred by\nNoneAdaBea\nSecond\nNoneAdaBea\nSave");
	yield* presses("Save");
	expect(got()).toMatchObject([{ clientIds: [], referredBy: null }]);
});
