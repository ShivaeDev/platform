import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Comment = Schema.Struct({ text: Schema.NonEmptyString.check(Schema.isMaxLength(2000)) });
const people = [
	["@ada", "Ada Lovelace"],
	["@adam", "Adam Smith"],
	["@grace", "Grace Hopper", "Navy"],
] as const;
const pages = [["[[sword]]", "Sword"]] as const;

const commentPage = shows((server) => {
	const Form = form(server.saves(Comment), (comment, { save }) => [
		comment.text("Comment", { enter: "saves", suggests: [...people, ...pages] }),
		save("Send"),
	]);
	return (h) => Form(h);
});

forms.it(
	"she writes the beginning of a name and takes it with Enter, and the next Enter sends",
	[commentPage],
	function* ({ got, pressesKeyIn, suggested, value, writesAtCaret }) {
		yield* writesAtCaret("Comment", "Ask @ad");
		expect(suggested()).toStrictEqual(["> Ada Lovelace", "Adam Smith"]);
		yield* pressesKeyIn("Comment", "ArrowDown");
		yield* pressesKeyIn("Comment", "Enter");
		expect([value({ label: "Comment" }), suggested(), got()]).toStrictEqual(["Ask @adam ", [], []]);
		yield* pressesKeyIn("Comment", "Enter");
		expect(got()).toStrictEqual([{ text: "Ask @adam " }]);
	},
);

forms.it("an address is no name, and Escape leaves the text alone", [commentPage], function* ({ pressesKeyIn, suggested, value, writesAtCaret }) {
	yield* writesAtCaret("Comment", "ada@a");
	expect(suggested()).toStrictEqual([]);
	yield* writesAtCaret("Comment", "see [[sw");
	expect(suggested()).toStrictEqual(["> Sword"]);
	yield* pressesKeyIn("Comment", "Escape");
	expect([suggested(), value({ label: "Comment" })]).toStrictEqual([[], "see [[sw"]);
});

forms.it("who walks through what is written keeps the arrow keys and Enter", [commentPage], function* ({ movesCaret, suggested, writesAtCaret }) {
	yield* writesAtCaret("Comment", "@ad");
	expect(suggested()).toStrictEqual(["> Ada Lovelace", "Adam Smith"]);
	yield* movesCaret("Comment", 0);
	expect(suggested()).toStrictEqual([]);
	yield* movesCaret("Comment", 3);
	expect(suggested()).toStrictEqual([]);
});

forms.it("after a name and a space Enter sends the comment", [commentPage], function* ({ got, pressesKeyIn, suggested, writesAtCaret }) {
	yield* writesAtCaret("Comment", "Ask @ad");
	yield* pressesKeyIn("Comment", "Enter");
	yield* writesAtCaret("Comment", "Ask @ada ");
	expect(suggested()).toStrictEqual([]);
	yield* pressesKeyIn("Comment", "Enter");
	expect(got()).toStrictEqual([{ text: "Ask @ada " }]);
});

const twoAdas = shows((server) => {
	const Form = form(server.saves(Comment), (comment, { save }) => [
		comment.text("Comment", {
			suggests: [
				["@Ada", "Ada", "Sales"],
				["@Ada", "Ada", "Support"],
			],
		}),
		save("Send"),
	]);
	return (h) => Form(h);
});
forms.it("two people of one name are both offered", [twoAdas], function* ({ suggested, writesAtCaret }) {
	yield* writesAtCaret("Comment", "@A");
	expect(suggested()).toStrictEqual(["> AdaSales", "AdaSupport"]);
});

const WORDS = [
	["{{boat:old}}", "boat", "Old"],
	["{{date:old}}", "date", "Old"],
	["{{date:new}}", "date", "New"],
] as const;
const tagPage = shows((server) => {
	const Form = form(server.saves(Comment), (comment, { save }) => [comment.text("Comment", { suggests: WORDS }), save("Send")]);
	return (h) => Form(h);
});
forms.it(
	"whoever corrects a name that is there gets the new one in place of all of it",
	[tagPage],
	function* ({ pressesKeyIn, suggested, value, writesAtCaret }) {
		yield* writesAtCaret("Comment", "A {{dat:old}} sails", "A {{dat".length);
		expect(suggested()).toStrictEqual(["> dateOld", "dateNew"]);
		yield* pressesKeyIn("Comment", "Enter");
		expect(value({ label: "Comment" })).toBe("A {{date:old}} sails");
	},
);

const bobPage = shows((server) => {
	const Form = form(server.saves(Comment), (comment, { save }) => [comment.text("Comment", { suggests: [["@bob", "Robert"]] }), save("Send")]);
	return (h) => Form(h);
});
forms.it("a person is found by what will stand in the text too", [bobPage], function* ({ suggested, writesAtCaret }) {
	yield* writesAtCaret("Comment", "@bo");
	expect(suggested()).toStrictEqual(["> Robert"]);
});
