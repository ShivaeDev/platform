import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { wood, workshopPage } from "#test/apps/workshop.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const table = {
	flavor: {},
	id: "table",
	needs: { [wood]: 4 },
	steps: [
		{ kind: "glue", note: "" },
		{ kind: "cut", note: "" },
	],
	title: "Table",
} as const;

forms.it(
	"whoever only looks hears each answer as a text to read, and nothing asks for one",
	[workshopPage(table, { readOnly: true })],
	function* ({ inRow, settle, text, value }) {
		yield* settle();
		expect([inRow("Item 1").value("Which"), inRow("Step 1").value("What")]).toStrictEqual(["Wood", "Glue"]);
		expect(value({ label: "Friend" })).toBe("");
		expect(text()).not.toContain("optional");
	},
);

forms.it("a table says once that its texts may be left empty", [workshopPage(table)], function* ({ group, settle, text }) {
	yield* settle();
	expect(group("Flavor (optional)")).toBe("valid: ");
	expect(text()).not.toContain("Friend (optional)");
});

forms.it("an answer that is off says that another row has it", [workshopPage(table)], function* ({ settle, titles }) {
	yield* settle();
	expect(titles()).toStrictEqual(["Glue: in another row"]);
});

const Shown = Schema.Struct({ daily: Schema.Boolean, id: Schema.String, stars: Schema.Int });
const ownPage = shows((server) => {
	const Form = form(server.saves(Shown), (own, { save }) => [
		own.daily("Daily"),
		own.stars.draw("Stars", ({ h, readOnly, set }) => [h.p.children(readOnly ? "Just to read" : "Yours"), Button(h, "Five").on("click", set(5))]),
		save("Save"),
	]);
	return (h) => Form(h, { daily: true, id: "a", readOnly: true, stars: 2 });
});

forms.it("a box to tick keeps its tick, and a control of the app's own is off", [ownPage], function* ({ inReach, picked, settle, text }) {
	yield* settle();
	expect(picked()).toStrictEqual(["Daily"]);
	expect(text()).toContain("Just to read");
	expect(inReach()).toStrictEqual([]);
});

const people = [
	["@ada", "Ada Lovelace"],
	["@adam", "Adam Smith"],
] as const;
const commentPage = shows((server) => {
	const Form = form(server.saves(Schema.Struct({ text: Schema.NonEmptyString.check(Schema.isMaxLength(2000)) })), (comment, { save }) => [
		comment.text("Comment", { suggests: people }),
		save("Send"),
	]);
	return (h) => Form(h);
});

forms.it("suggestions say how many there are, and what was taken", [commentPage], function* ({ pressesKeyIn, suggestionsSaid, writesAtCaret }) {
	yield* writesAtCaret("Comment", "Ask @ad");
	expect(suggestionsSaid()).toBe("2 suggestions");
	yield* pressesKeyIn("Comment", "Tab");
	expect(suggestionsSaid()).toBe("@ada written");
	yield* writesAtCaret("Comment", "Ask @ada now");
	expect(suggestionsSaid()).toBe("");
});
