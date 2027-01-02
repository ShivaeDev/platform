import { Schema } from "effect";
import { expect } from "vitest";
import { Client, ClientId, exercisesOf, studioForm, Workout } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const wholeClient = shows((server) => {
	const Form = form(server.saves(Client));
	return (h) => Form(h);
});

forms.it("a form of which nobody said a word asks for every field and saves them", [wholeClient], function* ({ got, picks, presses, said, types }) {
	yield* presses("Save");
	expect(said()).toBe("Kind: Pick one. 1 more to fix.");
	yield* types("Name", "Ada");
	yield* picks("Big company");
	yield* types("Your notes (optional)", "Likes tea");
	yield* types("Slug (optional)", "ada");
	yield* picks("Wants mail");
	yield* presses("Save");

	expect(got()).toStrictEqual([
		{ email: null, id: expect.any(String), kind: "bigCompany", name: "Ada", notes: "Likes tea", slug: "ada", wantsMail: true },
	]);
});

const followed = shows((server) => {
	const Form = form(server.saves(Client), (client, { rest, save }) => [
		client.name("Full name"),
		rest({ email: false, slug: client.slug({ follows: client.name.value?.toLowerCase().replaceAll(" ", "-") }) }),
		save(),
	]);
	return (h) => Form(h, { email: null });
});

forms.it(
	"a value follows another until somebody types there, also once they have emptied it",
	[followed],
	function* ({ presses, got, types, value, picks }) {
		yield* types("Full name", "Ada Byron");
		expect(value({ label: "Slug (optional)" })).toBe("ada-byron");
		yield* types("Slug (optional)", "countess");
		yield* types("Full name", "Ada King");
		expect(value({ label: "Slug (optional)" })).toBe("countess");
		yield* picks("Person");
		yield* types("Your notes (optional)", "-");
		yield* types("Slug (optional)", "ada");
		yield* presses("Save");
		expect(got()).toMatchObject([{ email: null, name: "Ada King", slug: "ada" }]);
		expect(value({ label: "Slug (optional)" })).toBe("");
	},
);

const workout = shows((server) => {
	const Form = studioForm(server.saves(Workout), (each, { rest, save }) => [
		rest({ sets: false }),
		each.sets("Sets", "Set", (one, { rest: others }) => [
			one.muscle(),
			one.exerciseId(
				"Exercise",
				from(one.muscle.value && exercisesOf(one.muscle.value), (all) => all.map(({ id, name }) => [id, name])),
			),
			others(),
		]),
		save(),
	]);
	return (h) => Form(h);
});

forms.it(
	"she picks a client as the app says it everywhere, and each row fetches its exercises once the muscle is known",
	[workout],
	function* ({ presses, picks, inRow, got, types, group }) {
		yield* picks("Ada");
		yield* types("Title (optional)", "Monday");
		yield* presses("Add set");
		expect(group("Set 1, Exercise")).toBe("missing");
		yield* inRow("Set 1").picks("Legs");
		yield* inRow("Set 1").picks("Lunge");
		yield* inRow("Set 1").types("Rest seconds", "60");
		yield* presses("Add set");
		yield* inRow("Set 2").picks("Back");
		yield* inRow("Set 2").picks("Row");
		yield* inRow("Set 2").types("Rest seconds", "90");
		yield* presses("Save");

		expect(got()).toMatchObject([
			{
				clientId: "ada",
				sets: [
					{ exerciseId: "lunge", muscle: "legs", restSeconds: 60 },
					{ exerciseId: "row", muscle: "back", restSeconds: 90 },
				],
			},
		]);
	},
);

const ClientItself = Schema.Struct({ id: ClientId, name: Schema.String });
const renames = shows((server) => {
	const Form = studioForm(server.saves(ClientItself));
	return (h) => Form(h, { id: ClientId.make("ada"), name: "Ada" });
});

forms.it(
	"a client whose name changes stays that client, also where the app says how to pick one",
	[renames],
	function* ({ presses, got, types, group }) {
		expect(group("Id")).toBe("missing");
		yield* types("Name (optional)", "Ada Byron");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: "ada", name: "Ada Byron" }]);
	},
);

const referred = shows((server) => {
	const Form = studioForm(server.saves(Schema.Struct({ friend: Schema.NullOr(ClientId), sponsor: Schema.optionalKey(ClientId) })));
	return (h) => Form(h);
});

forms.it("a client who may be missing is picked as well, and never typed", [referred], function* ({ got, presses, text }) {
	expect(text()).toBe("Friend\nNoneAdaBea\nSponsor\nNoneAdaBea\nSave");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ friend: null }]);
});

const added = shows((server) => {
	const Form = studioForm(server.saves(Schema.Struct({ fee: Schema.Int, sponsor: Schema.NullOr(ClientId) })), (run, { rest, save }) => [
		run.sponsor("Sponsor", { hint: "Who pays", null: "No sponsor", sets: (client) => ({ fee: client === "bea" ? 60 : 0 }) }),
		rest(),
		save(),
	]);
	return (h) => Form(h);
});

forms.it("what the view adds to a client leaves it the way a client is picked", [added], function* ({ got, picks, presses, text, value }) {
	expect(text()).toContain("No sponsorAdaBea\nWho pays");
	yield* picks("Bea");
	expect(value({ label: "Fee" })).toBe("60");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ fee: 60, sponsor: "bea" }]);
});
