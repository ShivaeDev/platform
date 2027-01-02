import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { viewOf } from "#ui/viewOf.ts";

const At = Schema.Struct({ city: Schema.String.check(Schema.isNonEmpty()), zip: Schema.NullOr(Schema.String) });
const Firm = Schema.Struct({
	at: At,
	branches: Schema.Array(Schema.Struct({ ...At.fields, since: Schema.Date.pipe(Schema.withConstructorDefault(Effect.succeed(new Date(0)))) })),
	id: Schema.String,
	mayCall: Schema.NullOr(Schema.Boolean),
	post: Schema.NullOr(At),
});
const firm: typeof Firm.Type = { at: { city: "Graz", zip: null }, branches: [], id: "1", mayCall: null, post: null };
const address = viewOf(At, ({ city, zip }, { h, row, set }) => [row(city("City"), zip("Zip")), Button(h, "Ulm").on("click", set({ city: "Ulm" }))]);

forms.it(
	"one address, written once, stands in a group, in a group that may be missing and in each row, and fills only its own fields",
	[
		shows((server) => {
			const Form = form(server.saves(Firm), (fields, { h, save }) => [
				fields.at("Office", address),
				fields.post("Post goes elsewhere", address),
				fields.branches("Branches", "Branch", (each, ui) => [...address(each, ui), each.since("Since", { zone: "UTC" })]),
				fields.mayCall("May we call?", { false: "No", null: "Not asked", true: "Yes" }),
				h.p(`In ${fields.branches.value.map(({ city = "?", zip }) => `${city} ${zip}`).join(", ")}`),
				save("Save"),
			]);
			return (h) => Form(h, firm);
		}),
	],
	function* ({ got, inRow, presses, reloads, picks, text }) {
		yield* presses("Add branch");
		yield* presses("Add branch");
		yield* inRow("Branch 1").types("Zip (optional)", "8010");
		expect(text()).toContain("In ? 8010, ? null");
		yield* inRow("Branch 2").presses("Ulm");
		yield* inRow("Branch 1").types("City", "Linz");
		yield* picks("No");
		yield* reloads();
		yield* presses("Save");

		const since = new Date(0);
		expect(got()).toStrictEqual([
			{
				...firm,
				branches: [
					{ city: "Linz", since, zip: "8010" },
					{ city: "Ulm", since, zip: null },
				],
				mayCall: false,
			},
		]);
	},
);

const Order = Schema.Struct({
	gift: Schema.NullOr(
		Schema.Struct({ from: Schema.String.check(Schema.isNonEmpty({ message: "Who is it from?" })), note: Schema.NullOr(Schema.String) }),
	),
	id: Schema.String,
});

forms.it(
	"a group that may be missing is a box to tick, asks its questions once ticked, and is sent as nothing when it is not",
	[
		shows((server) => {
			const Form = form(server.saves(Order), ({ gift }, { save }) => [
				gift("This is a gift", (fields) => [fields.from("From"), fields.note("Note")]),
				save("Save"),
			]);
			return (h) => Form(h, { gift: null, id: "1" });
		}),
	],
	function* ({ got, picks, presses, said, types }) {
		yield* picks("This is a gift");
		yield* presses("Save");
		expect(said()).toBe("This is a gift, From: Who is it from?.");
		yield* types("From", "Ada");
		yield* presses("Save");
		yield* picks("This is a gift");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{ gift: { from: "Ada", note: null }, id: "1" },
			{ gift: null, id: "1" },
		]);
	},
);
