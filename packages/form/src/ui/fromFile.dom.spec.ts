import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Members = Schema.Struct({ members: Schema.Array(Schema.Struct({ name: Schema.String })) });
const club = shows((server) => {
	const Form = form(server.saves(Members), (row, { save }) => [
		row.members.fromFile("Your list", (member) => [member.name("Name")]),
		save("Add members"),
	]);
	return (h) => Form(h);
});

forms.it("without a file nothing is saved, and she is brought to the button that takes one", [club], function* ({ focused, got, presses, said }) {
	yield* presses("Add members");

	expect(got()).toStrictEqual([]);
	expect(said()).toBe("Your list: Choose a file.");
	expect(focused()).toContain("Choose a file");
});

const fees = shows((server) => {
	const Fees = Schema.Struct({ members: Schema.Array(Schema.Struct({ fee: Schema.NullOr(Schema.Number), name: Schema.String })) });
	const Form = form(server.saves(Fees), (row, { save }) => [
		row.members.fromFile("Your list", (member) => [member.name("Name"), member.fee("Fee")]),
		save("Add members"),
	]);
	return (h) => Form(h);
});

forms.it(
	"each file that she chooses brings her to what it holds, and never to a button that stands where hers was",
	[fees],
	function* ({ chooses, focused, presses }) {
		yield* chooses("Your list", "good.csv", "Name,Fee", "Ada,12");
		expect(focused()).toBe("1 row from good.csv is ready.");

		yield* chooses("Your list", "bad.csv", "Name,Fee", "Ada,a lot");
		expect(focused()).toBe("1 of 1 line in bad.csv needs a repair.");

		yield* presses("Add members");
		expect(focused()).toBe("1 of 1 line in bad.csv needs a repair.");
	},
);

forms.it(
	"a column that she passes with the arrow keys stays with the field that has it",
	[fees],
	function* ({ chooses, got, presses, said, select, settle }) {
		yield* chooses("Your list", "list.csv", "Who,Fee", "Ada,12");
		yield* select({ label: "Name" }, "Fee (12)");
		yield* settle();
		yield* presses("Add members");
		expect(said()).toBe("Name and Fee take the same column of list.csv.");

		yield* select({ label: "Name" }, "Who (Ada)");
		yield* settle();
		yield* presses("Add members");
		expect(got()).toStrictEqual([{ members: [{ fee: 12, name: "Ada" }] }]);
	},
);

const Either = Schema.Struct({ members: Schema.Array(Schema.Struct({ name: Schema.String })), note: Schema.String });
const clubOrNote = shows((server) => {
	const Form = form(server.saves(Either), (row, { save }) => [
		row.note("Note"),
		row.note.value?.startsWith("later") ? null : row.members.fromFile("Your list", (member) => [member.name("Name")]),
		save("Add members"),
	]);
	return (h) => Form(h, { members: [] });
});

forms.it(
	"the people in a file are never kept on the device, also once the page no longer asks for it",
	[clubOrNote],
	function* ({ chooses, storedDrafts, text, types }) {
		yield* chooses("Your list", "members.csv", "Name", "Ada Lovelace");
		expect(text()).toContain("1 row from members.csv is ready.");
		yield* types("Note (optional)", "later");
		yield* types("Note (optional)", "later on");

		const stored = yield* storedDrafts();
		expect(stored).toContain("later on");
		expect(stored).not.toContain("Ada Lovelace");
	},
);

const Club = Schema.Struct({ id: Schema.String, members: Schema.optional(Members.fields.members), name: Schema.String });
const edited = shows((server) => {
	const Form = form(server.saves(Club), (row, { save }) => [
		row.name("Name"),
		row.members.fromFile("New list", (member) => [member.name("Name")]),
		save("Save"),
	]);
	return (h) => Form(h, { id: "a", members: [{ name: "Ada" }], name: "Rowing" });
});

forms.it("a list that may be left out needs no file, and the members the club has are not sent again", [edited], function* ({ got, presses }) {
	yield* presses("Save");

	expect(got()).toStrictEqual([{ id: "a", name: "Rowing" }]);
});
