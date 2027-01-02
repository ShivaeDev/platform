import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Texts = Schema.Struct({ id: Schema.String, words: Schema.Record(Schema.String, Schema.String) });
const textsPage = shows((server) => {
	const Form = form(server.saves(Texts), (all, { dirty, h, save }) => [
		all.words.each("Words", [
			["de", "German"],
			["en", "English"],
		]),
		h.p(dirty ? "Something is unsaved" : "All is saved"),
		save("Save"),
	]);
	return (h) => Form(h, { id: "1", words: { de: "", en: "Hi" } });
});
forms.it("who writes into an empty text and takes it back has changed nothing", [textsPage], function* ({ text, types }) {
	yield* types("German", "x");
	yield* types("German", "");
	expect(text()).toContain("All is saved");
});

const Words = Schema.Struct({ id: Schema.String, words: Schema.Record(Schema.String, Schema.String) });
const lateWords = shows((server) => {
	const Form = form(server.saves(Words), (all, { save }, { languages }: { readonly languages: readonly (readonly [string, string])[] }) => [
		all.words.each("Words", languages),
		save("Save"),
	]);
	let [loads, last] = [0, 0];
	return (h, turn) => {
		loads += turn < last ? 1 : 0;
		last = turn;
		return Form(h, { id: "1", languages: loads > 0 && turn === 0 ? [] : [["de", "German"]], words: { en: "Hi" } });
	};
});
forms.it(
	"her text waits for languages that the page gets later than the record",
	[lateWords],
	function* ({ got, presses, reloads, turns, types, value }) {
		yield* turns();
		yield* types("German", "Hallo");
		yield* reloads();
		yield* turns();
		expect(value({ label: "German" })).toBe("Hallo");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: "1", words: { de: "Hallo", en: "Hi" } }]);
	},
);
