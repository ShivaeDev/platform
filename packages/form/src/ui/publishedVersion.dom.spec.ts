import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Doc = Schema.Struct({ id: Schema.String, pinned: Schema.Boolean, title: Schema.String });
const docPage = shows((server) => {
	const Form = form(server.saves(Doc), (doc, { save }) => [doc.title("Title"), doc.pinned("Pinned"), save("Save")]);
	const mine = { id: "1", pinned: false, title: "Draft" };
	return (h, turn) => Form(h, turn === 1 ? { id: "1", pinned: true, readOnly: true, title: "Published" } : mine);
});
forms.it(
	"what she ticked is still ticked after she has looked at the published version, which had it too",
	[docPage],
	function* ({ picked, picks, turns }) {
		yield* picks("Pinned");
		yield* turns();
		yield* turns();
		expect(picked()).toStrictEqual(["Pinned"]);
	},
);

const startsPage = shows((server) => {
	const Form = form(server.saves(Doc), (doc, { save }) => [doc.title("Title"), doc.pinned("Pinned"), save("Save")]);
	const mine = { id: "1", pinned: false, title: "Mine" };
	return (h, turn) => Form(h, turn === 0 ? mine : { ...mine, startAt: "pinned", title: "Theirs" });
});
forms.it(
	"a newer record that comes together with another place to start at is shown",
	[startsPage],
	function* ({ focused, presses, turns, types, value }) {
		yield* types("Title (optional)", "Hers");
		yield* presses("Save");
		yield* turns();
		expect([value({ label: "Title (optional)" }), focused()]).toStrictEqual(["Theirs", "Pinned"]);
	},
);
const publishedFirst = shows((server) => {
	const Form = form(server.saves(Doc), (doc, { save }) => [doc.title("Title"), doc.pinned("Pinned"), save("Save")]);
	let [loads, last] = [0, 0];
	return (h, turn) => {
		loads += turn < last ? 1 : 0;
		last = turn;
		const isPublished = loads > 0 && turn === 0;
		return Form(h, isPublished ? { id: "1", pinned: true, readOnly: true, title: "Draft" } : { id: "1", pinned: false, title: "Draft" });
	};
});
forms.it("what she ticked before a reload waits behind the published version", [publishedFirst], function* ({ picked, picks, reloads, turns }) {
	yield* turns();
	yield* picks("Pinned");
	yield* reloads();
	yield* turns();
	expect(picked()).toStrictEqual(["Pinned"]);
});
