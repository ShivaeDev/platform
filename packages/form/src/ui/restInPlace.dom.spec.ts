import { Schema } from "effect";
import { expect } from "vitest";
import { Id } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Customer = Schema.Struct({
	id: Id,
	kind: Schema.Literals(["person", "company"]),
	name: Schema.Trim.check(Schema.isNonEmpty()),
	vat: Schema.String,
});
const inPlace = shows((server) => {
	const Form = form(server.saves(Customer), (one, { rest, save }) => [
		rest({ kind: "Who pays?", name: one.name("Full name", { placeholder: "Ada" }), vat: one.kind.value === "company" && one.vat("VAT number") }),
		save(),
	]);
	return (h) => Form(h, { vat: "" });
});

forms.it(
	"what the view says in rest stands in the place of its field, and nothing stands there while its condition is false",
	[inPlace],
	function* ({ got, picks, presses, said, text, types }) {
		yield* presses("Save");
		expect(said()).toBe("Who pays?: Pick one. 1 more to fix.");
		yield* picks("Person");
		expect(text()).toBe("Who pays?\nPersonCompany\nFull name\nRequired\nSave");
		yield* picks("Company");
		expect(text()).toBe("Who pays?\nPersonCompany\nFull name\nRequired\nVAT number (optional)\nSave");
		yield* types("VAT number (optional)", "DE1");
		yield* types("Full name", "Ada");
		yield* presses("Save");
		expect(got()).toMatchObject([{ kind: "company", name: "Ada", vat: "DE1" }]);
	},
);

const Person = Schema.String.annotate({ description: "A uuid, never shown", title: "Person" });
const Family = Schema.Struct({
	father: Schema.NullOr(Person),
	id: Id,
	letter: Schema.String.annotate({ description: "Plain text, no markdown" }).check(Schema.isMaxLength(40)),
	mother: Schema.NullOr(Person),
	motto: Schema.NullOr(Schema.String.annotateKey({ description: "One line", title: "Family motto" }).check(Schema.isMaxLength(40))),
	note: Schema.String.check(Schema.isMaxLength(40)).annotateKey({ description: "Only you see this" }),
});
const family = shows((server) => {
	const Form = form(server.saves(Family));
	return (h) => Form(h);
});
forms.it("the words of a field are said at its key, and a type that two fields share names neither", [family], function* ({ settle, text }) {
	yield* settle();
	expect(text()).toBe(
		"Father (optional)\nLetter (optional)\nMother (optional)\nFamily motto (optional)\nOne line\nNote (optional)\nOnly you see this\nSave",
	);
});
