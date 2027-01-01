import { Schema } from "effect";
import { expect } from "vitest";
import { first, noteFrom } from "#test/apps/noteFrom.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const theirs = { ...first, text: "Flour", title: "Bake", version: 2 };
const ASKS = "Somebody changed Title while you were writing.";

forms.it(
	"bob saves the title that alice is writing: her save waits, she reads his, keeps her own and saves it",
	[noteFrom([first, theirs])],
	function* ({ focused, got, presses, said, text, turns, types }) {
		yield* types("Title", "Mine");
		yield* turns();
		expect(said()).toBe(ASKS);
		expect(text()).toContain("Show theirs\nTitle\nBake");

		yield* presses("Save");
		expect([got(), focused()]).toStrictEqual([[], ASKS]);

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

const Entry = Schema.Struct({ content: Schema.Struct({ body: Schema.String }), id: Schema.Number });

forms.it(
	"a page shows bob's text beside the field of its own, until alice has chosen",
	[
		shows((server) => {
			const Form = form(server.saves(Entry), (entry, { h, save }) => [
				entry.content.body("Body"),
				entry.content.body.theirs !== undefined && h.p(`Bob wrote: ${entry.content.body.theirs}`),
				save("Save"),
			]);
			return (h, turn) => Form(h, { content: { body: turn === 0 ? "" : "Theirs" }, id: 1 });
		}),
	],
	function* ({ presses, text, turns, types }) {
		yield* types("Body (optional)", "Mine");
		expect(text()).not.toContain("Bob wrote");

		yield* turns();
		expect(text()).toContain("Bob wrote: Theirs");

		yield* presses("Take theirs");
		expect(text()).not.toContain("Bob wrote");
	},
);
