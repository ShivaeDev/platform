import { Schema } from "effect";
import { expect } from "vitest";
import { guestPage, rightsPage, team } from "#test/apps/guestPage.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

forms.it("a button that fills the keys on the page leaves the others in the table", [guestPage(team)], function* ({ got, presses }) {
	yield* presses("Let guests write");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...team, may: { admin: "All", guest: "Writes" } }]);
});

for (const [what, may] of [
	["changed", { admin: "Nothing", guest: "Reads" }],
	["deleted", { guest: "Reads" }],
] as const) {
	forms.it(
		`a key that the page does not name was ${what} meanwhile, which is not told and stays so`,
		[guestPage(team, { ...team, may })],
		function* ({ got, presses, text, turns, types }) {
			yield* types("Guest", "Writes");
			yield* turns();
			expect(text()).not.toContain("Somebody changed");
			yield* presses("Save");
			expect(got()).toStrictEqual([{ ...team, may: { ...may, guest: "Writes" } }]);
		},
	);
}

forms.it(
	"a key of the page that somebody changed meanwhile is asked about",
	[guestPage(team, { ...team, may: { guest: "Nothing" } })],
	function* ({ text, turns, types }) {
		yield* types("Guest", "Writes");
		yield* turns();
		expect(text()).toContain("Somebody changed May");
	},
);

const Names = Schema.Struct({ id: Schema.String, points: Schema.Record(Schema.String, Schema.Int) });
const fromServer: unknown = JSON.parse('{ "__proto__": 1, "constructor": 2 }');
forms.it(
	"a key may have a name that JavaScript uses itself, and may be typed or saved",
	[
		shows((server) => {
			const Form = form(server.saves(Names), (fields, { save }) => [
				fields.points("Points", "Player", (player) => [player.key("Name"), player.value("Has")]),
				save("Save"),
			]);
			return (h) => Form(h, { id: "1", points: Schema.decodeUnknownSync(Names.fields.points)(fromServer) });
		}),
	],
	function* ({ got, inRow, presses }) {
		yield* inRow("Player 1").types("Has", "3");
		yield* presses("Add player");
		yield* inRow("Player 3").types("Name", "toString");
		yield* inRow("Player 3").types("Has", "4");
		yield* presses("Save");
		expect(JSON.stringify(got())).toBe('[{"id":"1","points":{"__proto__":3,"constructor":2,"toString":4}}]');
	},
);

const Album = Schema.Struct({ id: Schema.String, photos: Schema.Array(Schema.Struct({ photo: Schema.NonEmptyString })) });
forms.it(
	"a link to a row leads to its own control, and not to what moves or removes it",
	[
		shows((server) => {
			const Form = form(server.saves(Album), (fields, { save }) => [
				fields.photos("Photos", "Photo", (each) =>
					each.photo.draw("Picture", ({ h, set }) => h.button.attr("type", "button").on("click", set("new")).children("Pick another")),
				),
				save("Save"),
			]);
			return (h) => Form(h, { id: "1", photos: [{ photo: "a" }, { photo: "b" }], startAt: "photos.1" });
		}),
	],
	function* ({ focused, settle }) {
		yield* settle();
		expect(focused()).toBe("Pick another");
	},
);

forms.it("what the page does not show is not kept on the device either", [guestPage(team)], function* ({ storedDrafts, types }) {
	yield* types("Guest", "Writes");
	const stored = JSON.stringify(yield* storedDrafts());
	expect(stored).toContain("Writes");
	expect(stored).not.toContain("admin");
});

forms.it("whoever takes back all that one key may do takes it out of the table", [rightsPage], function* ({ got, presses, within }) {
	const admin = within({ name: "Admin", role: "group" });
	const guest = within({ name: "Guest", role: "group" });
	yield* guest.click({ label: "Read" });
	yield* admin.click({ label: "Write" });
	yield* presses("Save");
	expect(got()).toStrictEqual([{ id: "team", may: { admin: ["read"] } }]);
});
