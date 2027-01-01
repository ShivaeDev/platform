import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { type Exercise, NewExercise, newExercise } from "#test/apps/exercise.ts";
import { crashes, forms, holdsSaves, offline, refuses, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

forms.it(
	"an exercise is saved as the schema says, and the form is ready for the next one under an id of its own",
	[
		shows((server) => {
			const Form = newExercise(server.command(NewExercise, (input): Exercise => ({ ...input, version: 1 })));
			return (h) => Form(h);
		}),
	],
	function* ({ focused, got, picks, presses, types, value }) {
		yield* types("Name", " Row ");
		yield* types("Rest (seconds, optional)", "90");
		yield* picks("Time");
		yield* picks("Per side");
		yield* presses("Save exercise");
		expect(value({ label: "Name" })).toBe("");
		expect(focused()).toBe("Name");

		yield* types("Name", "Squat");
		yield* presses("Save exercise");

		const id = expect.any(String);
		expect(got()).toStrictEqual([
			{ catalogSlug: null, id, load: "external", name: "Row", perSide: true, restSeconds: 90, tracks: "time" },
			{ catalogSlug: null, id, load: "external", name: "Squat", perSide: false, restSeconds: null, tracks: "weightReps" },
		]);
		const [first, second] = got().map((exercise) => Schema.decodeUnknownSync(NewExercise)(exercise).id);
		expect(second).not.toBe(first);
	},
);

const Idea = Schema.Struct({ cost: Schema.NullOr(Schema.Int), listId: Schema.String, title: Schema.Trim.check(Schema.isNonEmpty()) });

forms.it(
	"what the page gives every new idea is there again after a save, and not what the last one had",
	[
		shows((server) => {
			const Form = form(server.saves(Idea), (idea, { save }) => [idea.title("Title"), idea.cost("Cost"), save("Add idea")]);
			return (h) => Form(h, { cost: null, listId: "trips" });
		}),
	],
	function* ({ got, presses, types, value }) {
		yield* types("Title", "Pottery class");
		yield* types("Cost (optional)", "40");
		yield* presses("Add idea");

		expect(value({ label: "Title" })).toBe("");
		expect(value({ label: "Cost (optional)" })).toBe("");
		expect(got()).toStrictEqual([{ cost: 40, listId: "trips", title: "Pottery class" }]);
	},
);

const Row = Schema.Struct({ id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()) });

// A page with the sheet of a record. Moving on closes the sheet, and moving on again opens it.
const sheet = shows((server) => {
	const Form = form(server.saves(Row), (row, { save }) => [row.title("Title"), save("Save")]);
	return (h, turn) => h.div(turn % 2 === 0 && Form(h, { id: 1, title: "One" }));
});

forms.it("a double tap saves once, and a tap a second later saves again", [sheet], function* ({ got, presses, timePasses }) {
	yield* presses("Save");
	yield* presses("Save");
	const one = { id: 1, title: "One" };
	expect(got()).toStrictEqual([one]);

	yield* timePasses("1 second");
	yield* presses("Save");

	expect(got()).toStrictEqual([one, one]);
});

forms.it(
	"a sheet that is closed and opened again during its save shows the save as running and doesn't start another one",
	[holdsSaves, sheet],
	function* ({ answers, got, presses, said, turns, types }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* turns();
		yield* turns();
		expect(said()).toBe("Saving…");

		yield* presses("Save");
		yield* answers();

		expect(got()).toStrictEqual([{ id: 1, title: "Mine" }]);
	},
);

forms.it(
	"a save whose sheet she has closed goes on, and the page tells her when it failed",
	[holdsSaves, offline, sheet],
	function* ({ answers, notice, presses, turns, types }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* turns();

		yield* answers();

		expect(notice()).toContain("Something went wrong. Try again.");
	},
);

forms.it("a save that crashes says so and keeps her text", [crashes, sheet], function* ({ notice, presses, types, value }) {
	yield* types("Title", "Mine");
	yield* presses("Save");

	expect(notice()).toContain("Something went wrong. Try again.");
	expect(value({ label: "Title" })).toBe("Mine");
});

const Invitation = Schema.Struct({ email: Schema.NonEmptyString, listId: Schema.String });

// A page of invitations. Moving on shows the next list with the same form.
const invitation = shows((server) => {
	const Form = form(server.saves(Invitation), (person, { h, save, set }) => [
		person.email("Email"),
		Button(h, "Bea").on("click", set({ email: "bea@b.test" })),
		save("Invite"),
	]);
	return (h, turn) => Form(h, { listId: `list ${turn}` });
});

forms.it(
	"a refusal of the email stands beside it, takes the focus there, and goes once the email is another one",
	[refuses("email", "Already invited"), invitation],
	function* ({ focused, invalid, presses, said, types }) {
		yield* types("Email", "ada@b.test");
		yield* presses("Invite");
		expect(focused()).toBe("Email: Already invited");
		expect(said()).toBe("Not saved. Email: Already invited.");

		yield* types("Email", "ada@c.test");
		expect(invalid()).toStrictEqual([]);

		yield* presses("Invite");
		expect(invalid()).toStrictEqual(["Email"]);
		yield* presses("Bea");
		expect(invalid()).toStrictEqual([]);
	},
);

forms.it(
	"a refusal that comes after the page has moved on is a notice, and no mistake of the next invitation",
	[holdsSaves, refuses("email", "Already invited"), invitation],
	function* ({ answers, notice, invalid, presses, turns, types, value }) {
		yield* types("Email", "ada@b.test");
		yield* presses("Invite");
		yield* turns();
		yield* types("Email", "bea@b.test");

		yield* answers();

		expect(notice()).toContain("Already invited");
		expect(invalid()).toStrictEqual([]);
		expect(value({ label: "Email" })).toBe("bea@b.test");
	},
);

forms.it(
	"a save tells in the corner what it did, also when she has closed the sheet before the answer",
	[
		holdsSaves,
		shows((server) => {
			const Bottle = form(server.saves(Schema.Struct({ name: Schema.NonEmptyString })), (bottle, { save }) => [bottle.name("Name"), save("Save")]);
			return (h, turn) => (turn === 0 ? Bottle(h, { says: ({ name }) => `Saved ${name}` }) : h.p("Closed"));
		}),
	],
	function* ({ answers, notice, presses, turns, types }) {
		yield* types("Name", "Teapot");
		yield* presses("Save");
		yield* turns();
		expect(notice()).toBe("");

		yield* answers();
		expect(notice()).toContain("Saved Teapot");
	},
);
