import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { forms, holdsSaves, offline, refuses, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
const Person = Schema.Struct({ email: Schema.String, id: Id, name: Schema.String.check(Schema.isNonEmpty({ message: "Enter a name" })) });
const club = shows((server) => {
	const Form = form(server.saves(Schema.Struct({ members: Schema.Array(Person), note: Schema.String })), (row, { save }) => [
		row.note("Note"),
		row.members.fromFile("Your list", (member) => [member.name("Name"), member.email("Email")]),
		save("Add members"),
	]);
	return (h) => Form(h);
});
const HEADINGS = "Name,Email";
const ADA = "Ada,ada@x.org";
const BOB = "Bob,bob@x.org";

forms.it(
	"when the answer to her members got lost, they wait, and a second press sends the same ones, so the server can know them",
	[offline, club],
	function* ({ chooses, comesBack, got, presses, text }) {
		yield* chooses("Your list", "club.csv", HEADINGS, ADA);
		yield* presses("Add members");
		expect(text()).toContain("1 row from club.csv is ready.");
		yield* comesBack();

		yield* presses("Add members");

		const [first, second] = got();
		expect(first).toMatchObject({ members: [{ name: "Ada" }] });
		expect(second).toStrictEqual(first);
	},
);

forms.it(
	"a member whom the server refuses is told by the line in her file, and without that line the others go in",
	[refuses("members.1.email", "Somebody has this address"), club],
	function* ({ chooses, comesBack, got, presses, said, text }) {
		yield* chooses("Your list", "club.csv", HEADINGS, ADA, "", BOB);
		yield* presses("Add members");
		expect(text()).toContain("Email: Somebody has this address\n“bob@x.org” in line 4");
		expect(said()).toBe("1 of 2 lines in club.csv needs a repair.");
		yield* comesBack();

		yield* presses("Leave 1 line out");
		yield* presses("Add members");

		expect(got()).toMatchObject([{ members: [{ name: "Ada" }, { name: "Bob" }] }, { members: [{ name: "Ada" }] }]);
	},
);

forms.it(
	"after a reload her note is there, nothing of the list was kept on the device, and the form asks for the file again",
	[club],
	function* ({ chooses, got, presses, reloads, said, storedDrafts, types, value }) {
		yield* types("Note (optional)", "Spring");
		yield* chooses("Your list", "club.csv", HEADINGS, ADA);
		expect(yield* storedDrafts()).not.toContain("Ada");

		yield* reloads();
		yield* presses("Add members");

		expect(value({ label: "Note (optional)" })).toBe("Spring");
		expect(said()).toBe("Your list: Choose a file.");
		expect(got()).toStrictEqual([]);
	},
);

forms.it("starting over also takes away a file that needs a repair", [club], function* ({ chooses, presses, reloads, text, types }) {
	yield* types("Note (optional)", "Spring");
	yield* reloads();
	yield* chooses("Your list", "club.csv", HEADINGS, ",nobody");
	expect(text()).toContain("needs a repair");

	yield* presses("Start over");

	expect(text()).not.toContain("club.csv");
});

forms.it(
	"a second file that she chooses while the first is being saved waits for a save of its own",
	[holdsSaves, club],
	function* ({ answers, chooses, got, presses, text }) {
		yield* chooses("Your list", "spring.csv", HEADINGS, ADA);
		yield* presses("Add members");
		yield* chooses("Your list", "autumn.csv", HEADINGS, BOB);
		yield* answers();
		expect(text()).toContain("1 row from autumn.csv is ready.");

		yield* presses("Add members");

		expect(got()).toMatchObject([{ members: [{ name: "Ada" }] }, { members: [{ name: "Bob" }] }]);
	},
);

forms.it(
	"a team that somebody deletes counts for a file that is already open, also once she has left other lines out",
	[
		shows((server) => {
			const Payload = Schema.Struct({ members: Schema.Array(Schema.Struct({ name: Schema.String, teamId: Schema.String })) });
			const Form = form(server.saves(Payload), (row, { save }, { teams }: { readonly teams: readonly (readonly [string, string])[] }) => [
				row.members.fromFile("Your list", (member) => [member.name("Name"), member.teamId("Team", teams)]),
				save("Add members"),
			]);
			return (h, turn) => Form(h, { teams: [turn === 0 ? ["r", "Reds"] : ["b", "Blues"]] });
		}),
	],
	function* ({ chooses, presses, said, text, turns }) {
		yield* chooses("Your list", "club.csv", "Name,Team", "Ada,Reds", "Bob,Blues");
		expect(text()).toContain("“Blues” in line 3");
		yield* presses("Leave 1 line out");

		yield* turns();

		expect(text()).toContain("“Reds” in line 2");
		expect(text()).not.toContain("“Blues”");
		expect(said()).toBe("1 of 2 lines in club.csv needs a repair.");
	},
);

forms.it(
	"a file that she takes away again leaves the rest to be saved, and the people of the record are not sent as if a file had them",
	[
		shows((server) => {
			const Club = Schema.Struct({
				id: Schema.Number,
				members: Schema.optionalKey(Schema.Array(Schema.Struct({ name: Schema.String }))),
				title: Schema.String,
			});
			const Form = form(server.saves(Club), (row, { save }) => [
				row.title("Title"),
				row.members.fromFile("Members", (member) => [member.name("Name")]),
				save("Save"),
			]);
			return (h) => Form(h, { id: 1, members: [{ name: "Ada" }], title: "Chess" });
		}),
	],
	function* ({ chooses, focused, got, presses, types }) {
		yield* chooses("Members (optional)", "photo.jpg", "%PDF");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		yield* presses("Remove file");
		yield* chooses("Members (optional)", "wrong.csv", "Name", "Bob");
		yield* presses("Remove file");
		expect(focused()).toContain("Choose a file");
		yield* types("Title (optional)", "Chess club");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ id: 1, title: "Chess club" }]);
	},
);
