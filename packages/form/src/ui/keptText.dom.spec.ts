import { Schema } from "effect";
import { expect } from "vitest";
import { type Exercise, NewExercise, newExercise } from "#test/apps/exercise.ts";
import { forms, holdsSaves, nobodySignedIn, offline, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Row = Schema.Struct({ body: Schema.String, id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()) });
const one = { body: "", id: 1, title: "One" };

// The page opens the note once, and after it has moved on somebody else has changed its text.
const note = shows((server) => {
	const Form = form(server.saves(Row), (row, { save }) => [row.title("Title"), row.body("Body"), save("Save")]);
	return (h, turn) => Form(h, { props: { ...one, body: turn === 0 ? "" : "Theirs" } });
});
const BEFORE = "This is your text from before.";

forms.it(
	"typed text comes back after a reload and says so, a newer record shows where she typed nothing, and starting over forgets it",
	[note],
	function* ({ presses, reloads, storedDrafts, text, turns, types, value }) {
		yield* types("Title", "Mine");
		expect(text()).not.toContain(BEFORE);

		yield* reloads();
		yield* turns();
		expect(value({ label: "Title" })).toBe("Mine");
		expect(value({ label: "Body (optional)" })).toBe("Theirs");
		expect(text()).toContain(BEFORE);

		yield* presses("Start over");

		expect(value({ label: "Title" })).toBe("One");
		expect(text()).not.toContain(BEFORE);
		expect(yield* storedDrafts()).toBeUndefined();
	},
);

forms.it(
	"her text goes when she signs out, also what she typed during a save, and never shows to the next person",
	[holdsSaves, note],
	function* ({ answers, presses, signsIn, signsOut, storedDrafts, types, value }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* types("Title", "Mine too");
		expect(yield* storedDrafts()).toContain("Mine too");

		yield* signsOut();
		yield* answers();
		expect(yield* storedDrafts()).toBeUndefined();

		yield* signsIn("bob");
		expect(value({ label: "Title" })).toBe("One");
	},
);

forms.it("text that she left for more than a week is gone", [note], function* ({ reloads, text, types, value, waits }) {
	yield* types("Title", "Mine");
	yield* waits("6 days");
	yield* reloads();
	expect(value({ label: "Title" })).toBe("Mine");

	yield* waits("8 days");
	yield* reloads();

	expect(value({ label: "Title" })).toBe("One");
	expect(text()).not.toContain(BEFORE);
});

// Moving on closes the sheet, and moving on again opens it.
const sheet = shows((server) => {
	const Form = form(server.saves(Row), (row, { save }) => [row.title("Title"), row.body("Body"), save("Save")]);
	return (h, turn) => h.div(turn % 2 === 0 && Form(h, { props: one }));
});

forms.it(
	"a save that ends after its sheet closed takes its text along",
	[holdsSaves, sheet],
	function* ({ answers, presses, storedDrafts, turns, types }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* turns();
		expect(yield* storedDrafts()).toContain("Mine");

		yield* answers();

		expect(yield* storedDrafts()).toBeUndefined();
	},
);

forms.it(
	"an exercise whose answer was lost keeps its id over a reload, so that trying again adds no second one",
	[
		offline,
		shows((server) => {
			const Form = newExercise(server.command(NewExercise, (input): Exercise => ({ ...input, version: 1 })));
			return (h) => Form(h, {});
		}),
	],
	function* ({ comesBack, got, picks, presses, reloads, storedDrafts, types, value }) {
		yield* types("Name", "Row");
		yield* picks("Time");
		yield* presses("Save exercise");

		yield* reloads();
		yield* comesBack();
		expect(value({ label: "Name" })).toBe("Row");
		yield* presses("Save exercise");

		const [lost, again] = got();
		expect(again).toMatchObject({ name: "Row", tracks: "time" });
		expect(again).toStrictEqual(lost);
		expect(yield* storedDrafts()).toBeUndefined();
	},
);

const Plate = Schema.Struct({ also: Schema.String, size: Schema.Literals(["small", "large"]) });
const plate = shows((server) => {
	const Form = form(server.saves(Plate), (dish, { save }) => [
		dish.size("Size", { large: "Large", small: "Small" }),
		dish.size.value === "large" && dish.also("Also"),
		save("Save"),
	]);
	return (h) => Form(h, { props: { also: "salt" } });
});

forms.it(
	"text in a field that a choice had opened comes back after a reload, and is not sent once she closes that field",
	[plate],
	function* ({ got, picks, presses, reloads, types, value }) {
		yield* picks("Large");
		yield* types("Also (optional)", "pepper");
		yield* reloads();
		expect(value({ label: "Also (optional)" })).toBe("pepper");

		yield* picks("Small");
		yield* reloads();
		yield* presses("Save");

		expect(got()).toStrictEqual([{ also: "salt", size: "small" }]);
	},
);

forms.it(
	"two forms for one note on a page keep each its own text, and saving one leaves the other's",
	[
		shows((server) => {
			const Title = form(server.saves(Row), (row, { save }) => [row.title("Title"), save("Save title")]);
			const Body = form(server.saves(Row), (row, { save }) => [row.body("Body"), save("Save body")]);
			return (h) => h.div(Title(h, { key: "title", props: one }), Body(h, { key: "body", props: one }));
		}),
	],
	function* ({ presses, reloads, types, value }) {
		yield* types("Title", "Mine");
		yield* types("Body (optional)", "Long");
		yield* reloads();
		expect(value({ label: "Title" })).toBe("Mine");
		expect(value({ label: "Body (optional)" })).toBe("Long");

		yield* presses("Save title");
		yield* reloads();

		expect(value({ label: "Title" })).toBe("One");
		expect(value({ label: "Body (optional)" })).toBe("Long");
	},
);

const Before = Schema.Struct({ mood: Schema.String, name: Schema.String, sets: Schema.String });
const After = Schema.Struct({ mood: Schema.Literals(["good", "bad"]), name: Schema.String, sets: Schema.Array(Schema.Int) });

forms.it(
	"after an update of the app, text for a field that has changed is gone and all other text is there",
	[
		shows((server) => {
			const Old = form(server.saves(Before), (day, { save }) => [day.name("Name"), day.mood("Mood"), day.sets("Sets"), save("Save")]);
			const New = form(server.saves(After), (day, { save }) => [
				day.name("Name"),
				day.mood("Mood", { bad: "Bad", good: "Good" }),
				day.sets("Sets"),
				save("Save"),
			]);
			return (h, turn) => h.div(turn === 0 ? Old(h, {}) : New(h, {}));
		}),
	],
	function* ({ picked, turns, types, value }) {
		yield* types("Name (optional)", "Legs");
		yield* types("Mood (optional)", "fine");
		yield* types("Sets (optional)", "3");

		yield* turns();

		expect(value({ label: "Name (optional)" })).toBe("Legs");
		expect(value({ label: "Sets 1" })).toBe("");
		expect(picked()).toStrictEqual([]);
	},
);

const Account = Schema.Struct({ accessToken: Schema.String, email: Schema.String, password: Schema.Redacted(Schema.String) });

forms.it(
	"a password is never kept on the device, nor a field with the name of one",
	[
		shows((server) => {
			const Form = form(server.saves(Account), (account, { save }) => [
				account.email("Email"),
				account.password("Password", { autocomplete: "off" }),
				account.accessToken("Token"),
				save("Save"),
			]);
			return (h) => Form(h, {});
		}),
	],
	function* ({ storedDrafts, types }) {
		yield* types("Email (optional)", "a@b.test");
		yield* types("Password", "hunter2");
		yield* types("Token (optional)", "hunter3");

		const kept = yield* storedDrafts();
		expect(kept).toContain("a@b.test");
		expect(kept).not.toContain("hunter");
	},
);

const SignIn = Schema.Struct({ email: Schema.String, password: Schema.Redacted(Schema.String) });

forms.it(
	"the address that a visitor typed to sign in stands in the form for a forgotten password, and nothing of it is kept on the device",
	[
		nobodySignedIn,
		shows((server) => {
			const Enters = form(server.saves(SignIn), (own, { save }) => [
				own.email("Email"),
				own.password("Password", { autocomplete: "current-password" }),
				save("Sign in"),
			]);
			const Forgot = form(server.saves(Schema.Struct({ email: Schema.String })), (own, { save }) => [own.email("Your email"), save("Send link")]);
			return (h, turn) => h.div(turn === 0 ? Enters(h, {}) : Forgot(h, {}));
		}),
	],
	function* ({ got, presses, storedDrafts, text, turns, types, value }) {
		yield* types("Email (optional)", "a@b.test");
		yield* turns();
		expect(value({ label: "Your email (optional)" })).toBe("a@b.test");
		expect(text()).not.toContain(BEFORE);
		expect(yield* storedDrafts()).toBeUndefined();

		yield* presses("Send link");

		expect(got()).toStrictEqual([{ email: "a@b.test" }]);
	},
);
