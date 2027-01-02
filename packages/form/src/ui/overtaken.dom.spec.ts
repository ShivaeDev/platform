import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { first, noteFrom } from "#test/apps/noteFrom.ts";
import { taskFrom } from "#test/apps/taskFrom.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const theirs = { ...first, text: "Flour", title: "Bake", version: 2 };
const ASKS = "Somebody changed Title while you were writing. Choose whose to save.";

forms.it(
	"bob saves the title that alice is writing: her save waits, she reads his, keeps her own and saves it",
	[noteFrom([first, theirs])],
	function* ({ focused, got, presses, said, text, turns, types }) {
		yield* types("Title", "Mine");
		yield* turns();
		expect(said()).toBe(ASKS);
		expect(text()).toContain("Title, theirs\nBake");

		yield* presses("Save");
		expect([got(), focused()]).toStrictEqual([[], "Somebody changed Title"]);

		yield* presses("Keep mine");
		expect(text()).not.toContain(ASKS);
		expect(focused()).toBe("Save");

		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...theirs, title: "Mine" }]);
	},
);

forms.it(
	"alice takes what bob wrote into the title and keeps the text that only she has changed",
	[noteFrom([first, { ...theirs, text: first.text }])],
	function* ({ got, presses, turns, types, value }) {
		yield* types("Title", "Mine");
		yield* types("Text (optional)", "Bread");
		yield* turns();

		yield* presses("Take theirs");
		expect(value({ label: "Title" })).toBe("Bake");

		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...theirs, text: "Bread" }]);
	},
);

const LONG = "Flour, yeast, salt and the good butter from the market, not the one in the fridge";

forms.it(
	"alice is asked before her long text makes way for bob's, and keeps it when she cancels",
	[noteFrom([first, theirs])],
	function* ({ presses, turns, types, value }) {
		yield* types("Text (optional)", LONG);
		yield* turns();

		yield* presses("Take theirs");
		yield* presses("Cancel");
		expect(value({ label: "Text (optional)" })).toBe(LONG);
	},
);

forms.it(
	"alice gives up her long text once she has said so, and can save at once",
	[noteFrom([first, theirs])],
	function* ({ dialog, focused, presses, settle, turns, types, value }) {
		yield* types("Text (optional)", LONG);
		yield* turns();

		yield* presses("Take theirs");
		yield* dialog({ name: "Give up your text?", role: "alertdialog" }).click({ name: "Take theirs", role: "button" });
		yield* settle();
		expect([value({ label: "Text (optional)" }), focused()]).toStrictEqual(["Flour", "Save"]);
	},
);

forms.it(
	"what alice left half written asks her too when bob has changed it before she comes back, and again when he changes it once more",
	[noteFrom([first, theirs, { ...theirs, title: "Bake bread", version: 3 }])],
	function* ({ presses, reloads, text, turns, types, value }) {
		yield* types("Title", "Mine");
		yield* reloads();
		yield* turns();
		expect(value({ label: "Title" })).toBe("Mine");
		expect(text()).toContain(ASKS);

		yield* presses("Keep mine");
		yield* reloads();
		yield* turns();
		expect(value({ label: "Title" })).toBe("Mine");
		expect(text()).not.toContain(ASKS);

		yield* turns();
		expect(text()).toContain("Bake bread");
	},
);

forms.it(
	"nobody is asked about their own save, nor when both have written the same",
	[holdsSaves, noteFrom([first, { ...first, title: "Mine", version: 2 }, { ...first, title: "Same", version: 3 }])],
	function* ({ answers, presses, text, turns, types }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* types("Title", "Mine too");
		yield* turns();
		yield* answers();
		expect(text()).not.toContain("Somebody changed");

		yield* types("Title", "Same");
		yield* turns();
		expect(text()).not.toContain("Somebody changed");
	},
);

const Place = Schema.Struct({
	address: Schema.Struct({ city: Schema.String, street: Schema.String }),
	id: Schema.Number,
	note: Schema.optionalKey(Schema.String),
	reason: Schema.String,
});

// Bob writes another street and the first note.
const place = shows((server) => {
	const Form = form(server.saves(Place), ({ address, note, reason }, { h, save }) => [
		address.street("Street"),
		address.city("City"),
		note("Note"),
		note.theirs !== undefined && h.p(`Bob's note is ${note.theirs}`),
		reason("Reason"),
		save("Save"),
	]);
	return (h, turn) =>
		turn === 0
			? Form(h, { address: { city: "Bonn", street: "Old road" }, id: 1 })
			: Form(h, { address: { city: "Bonn", street: "New road" }, id: 1, note: "Theirs" });
});

forms.it(
	"bob corrects the street while alice types the city, which asks nothing, and the first note of both asks for the note alone",
	[place],
	function* ({ presses, said, text, turns, types, value }) {
		yield* types("City (optional)", "Berlin");
		yield* types("Note (optional)", "Mine");
		yield* turns();
		expect(said()).toBe("Somebody changed Note while you were writing. Choose whose to save.");
		expect(text()).toContain("Bob's note is Theirs");

		yield* presses("Take theirs");
		expect(text()).not.toContain("Bob's note");
		expect([value({ label: "Street (optional)" }), value({ label: "City (optional)" }), value({ label: "Note (optional)" })]).toStrictEqual([
			"New road",
			"Berlin",
			"Theirs",
		]);
	},
);

const old = { id: 1, kind: "other", why: "Old" } as const;

forms.it(
	"a field that bob's change takes off the screen asks nothing, and one that he emptied says so",
	[taskFrom(old, { ...old, why: null }, { ...old, kind: "plain", why: "Theirs" })],
	function* ({ got, presses, said, text, turns, types }) {
		yield* types("Why (optional)", "Mine");
		yield* turns();
		expect(text()).toContain("Why, theirs\nThey left it empty.");

		yield* turns();
		expect(said()).toBe("");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: 1, kind: "plain", why: "Theirs" }]);
	},
);

const Poster = Schema.Struct({ heroImage: Schema.String, id: Schema.Number, title: Schema.String });

// The page draws the picture by itself, so the form never hears its name.
const poster = shows((server) => {
	const Form = form(server.saves(Poster), ({ heroImage, title }, { h, save, set }) => [
		title("Title"),
		h.p(`Shows ${heroImage.value}`),
		Button(h, "Use the sea").on("click", set({ heroImage: "sea" })),
		save("Save"),
	]);
	return (h, turn) => Form(h, { heroImage: turn === 0 ? "lake" : "forest", id: 1, title: "Summer" });
});

forms.it(
	"alice picks a picture that the page draws by itself while bob picks another, and the question names it after its field",
	[poster],
	function* ({ presses, said, turns }) {
		yield* presses("Use the sea");
		yield* turns();
		expect(said()).toBe("Somebody changed Hero image while you were writing. Choose whose to save.");
	},
);
