import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { addDays, Day, Days, type TakenDays } from "@shivaedev/identity/day.ts";
import { LaterGrid } from "@shivaedev/kit/adapters/LaterGrid.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const today = Day.make("2027-01-11");

// A file of stories loads the calendar's code once, so this one stands alone.
forms.it(
	"on a slow connection her page changes before the calendar arrives, and then two presses still pick a span",
	[
		shows((server) => {
			const Reserve = form(
				server.saves(Schema.Struct({ days: Days, toolId: Schema.Number })),
				(loan, { save }, page: { readonly taken: TakenDays }) => [loan.days("When", page.taken), save("Reserve")],
			);
			return (h, turn) => Reserve(h, { taken: { taken: [], today: addDays(today, turn - 2) }, toolId: 1 });
		}),
	],
	function* ({ got, presses, turns }) {
		yield* turns();
		yield* turns();
		yield* Effect.promise(LaterGrid.preload);
		yield* presses("Tuesday, January 12, 2027");
		yield* presses("Thursday, January 14, 2027");
		yield* presses("Reserve");
		expect(got()).toStrictEqual([{ days: { from: "2027-01-12", to: "2027-01-14" }, toolId: 1 }]);
	},
);
