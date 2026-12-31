import { Schema } from "effect";
import { expect } from "vitest";
import { first, noteFrom } from "#test/apps/noteFrom.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

forms.it(
	"a newer record replaces what she has not typed over, also between two words, and is the version that she saves on",
	[noteFrom([first, { ...first, exerciseId: "row", text: "Eggs", title: "Theirs", version: 2 }])],
	function* ({ got, presses, text, turns, types, value }) {
		expect(value({ label: "Text (optional)" })).toBe("Eggs\nMilk");
		yield* types("Title", "Buy ");

		yield* turns();

		expect(value({ label: "Title" })).toBe("Buy ");
		expect(value({ label: "Text (optional)" })).toBe("Eggs");
		expect(text()).toContain("Unsaved");

		yield* presses("Save");

		expect(got()).toStrictEqual([{ exerciseId: "row", id: 1, text: "Eggs", title: "Buy", version: 2 }]);
		expect(text()).toContain("Nothing to save");
	},
);

forms.it(
	"a field that she changed and put back as it was follows the newer record too, so her save takes nothing back",
	[noteFrom([first, { ...first, text: "Eggs", title: "Theirs", version: 2 }])],
	function* ({ got, presses, turns, types, value }) {
		yield* types("Title", "Mine");
		yield* types("Title", first.title);

		yield* turns();
		expect(value({ label: "Title" })).toBe("Theirs");

		yield* types("Text (optional)", "Bread");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...first, text: "Bread", title: "Theirs", version: 2 }]);
	},
);

forms.it(
	"text typed for one note never reaches the next one, and waits there for her until she comes back",
	[noteFrom([first, { ...first, id: 2, title: "Second" }, first])],
	function* ({ got, presses, turns, types, value }) {
		yield* types("Title", "Mine");

		yield* turns();
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...first, id: 2, title: "Second" }]);

		yield* turns();
		expect(value({ label: "Title" })).toBe("Mine");
	},
);

forms.it(
	"what she saved stays on screen until the page has the saved note, also when the page changes beside it, and her next save builds on it",
	[noteFrom([first, first])],
	function* ({ got, presses, turns, types, value }) {
		yield* types("Title", "Mine");
		yield* presses("Save");

		yield* turns();
		expect(value({ label: "Title" })).toBe("Mine");
		yield* types("Text (optional)", "Eggs");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{ ...first, title: "Mine" },
			{ ...first, text: "Eggs", title: "Mine", version: 2 },
		]);
	},
);

const Item = Schema.Struct({
	id: Schema.Number,
	note: Schema.optionalKey(Schema.String),
	price: Schema.optionalKey(Schema.Int),
	title: Schema.String,
});

forms.it(
	"a detail that she adds or takes away is still added or gone with the next save",
	[
		shows((server) => {
			const Form = form(server.saves(Item), (item, { save }) => [item.title("Title"), item.note("Note"), item.price("Price"), save("Save")]);
			return (h) => Form(h, { props: { id: 1, price: 12, title: "One" } });
		}),
	],
	function* ({ got, presses, types }) {
		yield* types("Note (optional)", "Bring water");
		yield* types("Price (optional)", "");
		yield* presses("Save");
		yield* types("Title (optional)", "Two");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{ id: 1, note: "Bring water", title: "One" },
			{ id: 1, note: "Bring water", title: "Two" },
		]);
	},
);

const Pictured = Schema.Struct({ itemId: Schema.String, photoId: Schema.optionalKey(Schema.NullOr(Schema.String)), title: Schema.String });

forms.it(
	"what she types into an item stays when somebody else changes the photo of that item",
	[
		shows((server) => {
			const Form = form(server.saves(Pictured), (item, { save }) => [item.title("Title"), save("Save")]);
			return (h, turn) => Form(h, { props: { itemId: "1", photoId: turn === 0 ? null : "theirs", title: "One" } });
		}),
	],
	function* ({ turns, types, value }) {
		yield* types("Title (optional)", "Two");
		yield* turns();
		expect(value({ label: "Title (optional)" })).toBe("Two");
	},
);

const Entry = Schema.Struct({ day: Schema.String.annotate({ format: "date" }), text: Schema.String });
const Question = Schema.Struct({ body: Schema.String, place: Schema.Literals(["morning", "evening"]) });

forms.it(
	"a journal goes by its day and two questions without an id by the key that the page gives them, so no text ends up in another one",
	[
		shows((server) => {
			const Journal = form(server.saves(Entry), (entry, { save }) => [entry.text("Entry"), save("Save entry")]);
			const Ask = form(server.saves(Question), (question, { save }) => [question.body("Question"), save("Ask")]);
			return (h, turn) => {
				const place = turn === 0 ? "morning" : "evening";
				return h.div(Journal(h, { props: { day: turn === 0 ? "2026-12-30" : "2026-12-31" } }), Ask(h, { key: place, props: { place } }));
			};
		}),
	],
	function* ({ got, presses, turns, types }) {
		yield* types("Entry (optional)", "About Wednesday");
		yield* types("Question (optional)", "Slept well?");

		yield* turns();
		yield* presses("Save entry");
		yield* presses("Ask");

		expect(got()).toStrictEqual([
			{ day: "2026-12-31", text: "" },
			{ body: "", place: "evening" },
		]);
	},
);

const Lift = Schema.Struct({
	brand: Schema.NullOr(Schema.String),
	note: Schema.optionalKey(Schema.String),
	rest: Schema.NullOr(Schema.Int),
	title: Schema.String,
});

forms.it(
	"what she left alone is sent as it came, what she emptied as nothing, and what the command does not name is not sent",
	[
		shows((server) => {
			const Form = form(server.saves(Lift), (lift, { save }) => [
				lift.title("Title"),
				lift.brand("Brand"),
				lift.rest("Rest"),
				lift.note("Note"),
				save("Save"),
			]);
			const row = { brand: "", owner: "ada", rest: 90, title: "A" };
			return (h) => Form(h, { props: row });
		}),
	],
	function* ({ got, presses, types }) {
		yield* types("Title (optional)", "B");
		yield* types("Rest (optional)", " ");

		yield* presses("Save");

		expect(got()).toStrictEqual([{ brand: "", rest: null, title: "B" }]);
	},
);
