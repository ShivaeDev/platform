import { Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { workbookFile } from "#test/imports/workbookFile.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const payments = shows((server) => {
	const Payload = Schema.Struct({ payments: Schema.Array(Schema.Struct({ amount: Schema.Number, day: Day })).check(Schema.isMaxLength(3)) });
	const Form = form(server.saves(Payload), (row, { save }) => [
		row.payments.fromFile("Your payments", (payment) => [payment.day("Day"), payment.amount("Amount")]),
		save("Add payments"),
	]);
	return (h) => Form(h);
});

forms.it(
	"what her bank's file leaves open she answers once, and every line is saved as she meant it",
	[payments],
	function* ({ chooses, got, presses, text }) {
		yield* chooses("Your payments", "bank.csv", "Day;Amount", "03/04/2026;1.250", "05/06/2026;2.500");
		expect(text()).toContain("Which day is 03/04/2026 in bank.csv?");

		yield* presses("April 3");
		yield* presses("1250");
		yield* presses("Add payments");

		expect(got()).toStrictEqual([
			{
				payments: [
					{ amount: 1250, day: "2026-04-03" },
					{ amount: 2500, day: "2026-06-05" },
				],
			},
		]);
	},
);

forms.it(
	"a day that an American Excel has turned round is asked about, and comes in as the bank wrote it",
	[payments],
	function* ({ chooses, got, presses, text }) {
		yield* chooses("Your payments", "bank.csv", "Day;Amount", "2026-03-04;12,5", "25/04/2026;7,5");
		expect(text()).toContain("Excel may have swapped the day and the month.");

		yield* presses("April 3");
		yield* presses("Add payments");

		expect(got()).toMatchObject([{ payments: [{ day: "2026-04-03" }, { day: "2026-04-25" }] }]);
	},
);

forms.it("a file with more lines than can come in at once says so before anything is sent", [payments], function* ({ chooses, got, presses, said }) {
	yield* chooses("Your payments", "bank.csv", "Day;Amount", ...["01", "02", "03", "04"].map((day) => `${day}.12.2026;7`));
	yield* presses("Add payments");

	expect(said()).toBe("bank.csv has 4 rows, and at most 3 can come in at once. Split it into several files.");
	expect(got()).toStrictEqual([]);
});

const guests = shows((server) => {
	const Payload = Schema.Struct({
		guests: Schema.Array(Schema.Struct({ name: Schema.String })),
		note: Schema.String,
	});
	const Form = form(server.saves(Payload), (row, { save }) => [row.guests.fromFile("Your guests", (guest) => [guest.name("Name")]), save("Invite")]);
	return (h) => Form(h, { note: "" });
});

forms.it(
	"a list without headings on the second sheet comes in once she says where it is",
	[guests],
	function* ({ chooses, got, presses, select, settle }) {
		const sheets = '<sheet name="Notes" r:id="r1"/><sheet name="Guests" r:id="r2"/>';
		const book = yield* workbookFile('<row r="1"><c r="A1"><v>1</v></c></row>', { sheets });
		yield* chooses("Your guests", "party.xlsx", new Uint8Array(book));
		yield* select({ label: "Sheet" }, "Guests");
		yield* settle();
		yield* select({ label: "The headings stand in" }, "This file has no headings");
		yield* settle();
		yield* select({ label: "Name" }, "Column A (2)");
		yield* settle();
		yield* presses("Invite");

		expect(got()).toMatchObject([{ guests: [{ name: "2" }] }]);
	},
);

forms.it("a file above what the server takes is told to be split, and not sent", [guests], function* ({ chooses, got, presses, said }) {
	yield* chooses("Your guests", "party.csv", "Name", ...Array.from({ length: 1100 }, () => "A".repeat(1000)));
	yield* presses("Invite");

	expect(said()).toBe("party.csv is too large to come in at once. Split it into several files.");
	expect(got()).toStrictEqual([]);
});

forms.it(
	"what stays behind in the file is said before she saves, and the line that she left out also afterwards",
	[payments],
	function* ({ chooses, presses, said, text }) {
		yield* chooses("Your payments", "bank.csv", "Day;Amount;Text", "01.12.2026;7;Rent", "02.12.2026;a lot;Gas", ";;Goodbye");
		yield* presses("Leave 1 line out");
		expect(text()).toContain("Stays in the file: Text.");
		expect(text()).toContain("1 line holds nothing in these columns.");

		yield* presses("Add payments");

		expect(said()).toBe("Left out of bank.csv: line 3. Once they are repaired, bring in only these.");
	},
);
