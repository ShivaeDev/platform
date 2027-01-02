import { Schema } from "effect";
import { expect } from "vitest";
import { stagesPage } from "#test/apps/stagesPage.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Text = Schema.Trim.check(Schema.isNonEmpty({ message: "Write something" }));
const A = Schema.Struct({ from: Text, kind: Schema.Literal("gift") });
const B = Schema.Struct({ days: Schema.Int, kind: Schema.Literal("loan") });
forms.it(
	"who picks a row by its name and then renames that row picks again, and the choice from before does not come back by itself",
	[stagesPage({ first: "a", id: "1", stages: [{ key: "a" }, { key: "b" }] })],
	function* ({ got, inRow, picks, presses, said }) {
		yield* picks("b");
		yield* inRow("Stage 2").types("Key", "c");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(said()).toBe("Starts at: Pick again.");
		yield* picks("c");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ first: "c", id: "1", stages: [{ key: "a" }, { key: "c" }] }]);
	},
);
forms.it(
	"a new row is offered as soon as it has its key, by its key until it has its name",
	[stagesPage({ first: "a", id: "1", stages: [{ key: "a", label: "Apple" }] })],
	function* ({ got, inRow, picks, presses }) {
		yield* presses("Add stage");
		yield* inRow("Stage 2").types("Key", "b");
		yield* picks("b");
		yield* inRow("Stage 2").types("Label (optional)", "Banana");
		yield* picks("Apple");
		yield* picks("Banana");
		yield* presses("Save");
		expect(got()).toMatchObject([{ first: "b" }]);
	},
);
forms.it(
	"one group or one of several that may be left out is kept through a reload, and is left out again",
	[
		shows((server) => {
			const Form = form(
				server.saves(Schema.Struct({ id: Schema.String, one: Schema.NullOr(A), other: Schema.optional(Schema.Union([A, B])) })),
				(v, { save }) => [
					v.one("A gift", (g) => g.from("From")),
					v.other("Or", { gift: ["Gift", ({ from }) => from("Giver")], loan: ["Loan", ({ days }) => days("Days")], null: "Nothing" }),
					save("Save"),
				],
			);
			return (h) => Form(h, { id: "1", one: null });
		}),
	],
	function* ({ got, picks, picked, presses, reloads, types }) {
		expect(picked()).toStrictEqual(["Nothing"]);
		yield* presses("Save");
		yield* picks("A gift");
		yield* types("From", "Ada");
		yield* picks("Loan");
		yield* types("Days", "3");
		yield* reloads();
		yield* presses("Save");
		yield* picks("Nothing");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{ id: "1", one: null },
			{ id: "1", one: { from: "Ada", kind: "gift" }, other: { days: 3, kind: "loan" } },
			{ id: "1", one: { from: "Ada", kind: "gift" } },
		]);
	},
);

forms.it(
	"yes, no or nothing are three answers",
	[
		shows((server) => {
			const Form = form(server.saves(Schema.Struct({ id: Schema.String, loud: Schema.NullOr(Schema.Boolean) })), ({ loud }, { save }) => [
				loud("Loud", { false: "No", null: "As usual", true: "Yes" }),
				save("Save"),
			]);
			return (h) => Form(h, { id: "1", loud: true });
		}),
	],
	function* ({ got, picks, presses }) {
		yield* picks("No");
		yield* presses("Save");
		yield* picks("As usual");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{ id: "1", loud: false },
			{ id: "1", loud: null },
		]);
	},
);
