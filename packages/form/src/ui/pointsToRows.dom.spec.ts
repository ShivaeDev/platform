import { expect } from "vitest";
import { questPage } from "#test/apps/questPage.ts";
import { forms } from "#test/page/formStory.ts";

const stages = [
	{ id: "a", name: "Camp" },
	{ id: "b", name: "Lake" },
] as const;

forms.it(
	"a saved choice is not sent once the row that it points to is removed, and comes back with the row",
	[questPage({ first: "b", last: "a", stages })],
	function* ({ got, presses, said }) {
		yield* presses("Remove stage 2");
		yield* presses("Save");
		expect([got(), said()]).toStrictEqual([[], "First: Pick again."]);
		yield* presses("Put back stage 2");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ first: "b", id: "1", last: "a", stages }]);
	},
);

forms.it(
	"a choice that a button fills in and nobody is offered is told before it is sent",
	[questPage({ first: "a", stages })],
	function* ({ got, presses, said }) {
		yield* presses("Start at the cave");
		yield* presses("Save");
		expect([got(), said()]).toStrictEqual([[], "First: Pick again."]);
	},
);

forms.it("a new entry points to its first row, also after a reload", [questPage({})], function* ({ got, inRow, presses, reloads, settle, within }) {
	yield* inRow("Stage 1").types("Name", "Camp");
	yield* within({ name: "First", role: "radiogroup" }).click({ label: "Camp" });
	yield* settle();
	yield* reloads();
	yield* presses("Save");
	const made = expect.stringMatching(/^[\da-f-]{36}$/u);
	expect(got()).toStrictEqual([{ first: made, id: "1", stages: [{ id: made, name: "Camp" }] }]);
});
