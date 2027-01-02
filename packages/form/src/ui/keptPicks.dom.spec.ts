import { Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const payments = shows((server) => {
	const Payload = Schema.Struct({ payments: Schema.Array(Schema.Struct({ amount: Schema.Number, day: Day })) });
	const Form = form(server.saves(Payload), (row, { save }) => [
		row.payments.fromFile("Your payments", (payment) => [payment.day("Day"), payment.amount("Amount")]),
		save("Add payments"),
	]);
	return (h) => Form(h);
});
const HEADINGS = "Buchungstag;Valuta;Betrag";

forms.it(
	"the columns that ada picked for her bank's file are known next month, and bob is asked for his own",
	[payments],
	function* ({ chooses, got, presses, reloads, said, select, settle, signsIn, text, timePasses }) {
		yield* chooses("Your payments", "january.csv", "Account 7", HEADINGS, "31.01.2027;01.02.2027;-3,50");
		expect(said()).toBe("Say which column of january.csv holds Day and Amount.");
		yield* select({ label: "Day" }, "Buchungstag (31.01.2027)");
		yield* settle();
		yield* select({ label: "Amount" }, "Betrag (-3,50)");
		yield* settle();
		yield* presses("Add payments");

		yield* timePasses("31 days");
		yield* reloads();
		yield* chooses("Your payments", "february.csv", HEADINGS, "28.02.2027;01.03.2027;-7,20");
		expect(text()).toContain("The columns are the ones that you picked last time.");
		yield* presses("Add payments");

		expect(got()).toStrictEqual([{ payments: [{ amount: -3.5, day: "2027-01-31" }] }, { payments: [{ amount: -7.2, day: "2027-02-28" }] }]);

		yield* signsIn("bob");
		yield* chooses("Your payments", "february.csv", HEADINGS, "28.02.2027;01.03.2027;-7,20");
		expect(said()).toBe("Say which column of february.csv holds Day and Amount.");
	},
);
