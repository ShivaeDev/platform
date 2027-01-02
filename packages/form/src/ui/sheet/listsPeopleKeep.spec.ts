import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rowsOf } from "#test/imports/rowsOf.ts";
import { sheetStory } from "#test/imports/sheetStory.ts";

const euros = Object.assign((cents: number) => `€${cents / 100}`, { currency: "EUR" });

sheetStory.it("allergies, an arrival, a fee and a group are read as what the command takes", [], function* ({ reads }) {
	const Child = rowsOf({
		allergies: Schema.Array(Schema.Literals(["milk", "nuts"])),
		arrives: Schema.Date,
		fee: Schema.Int,
		group: Schema.Number,
		phone: Schema.String,
	});
	const good = ["Nuts, milk", "2026-12-31T18:30", 12.5, "bees", 1_712_345];
	const found = yield* reads(
		Child,
		(child) => [
			child.allergies("Allergies", { milk: "Milk", nuts: "Nuts" }),
			child.arrives("Arrives", { zone: "Europe/Berlin" }),
			child.fee("Fee", euros),
			child.group("Group", [[7, "Bees"]]),
			child.phone("Phone"),
		],
		[["Allergies", "Arrives", "Fee", "Group", "Phone"], good, ["Nuts, Fish", ...good.slice(1)]],
	);

	expect(found.rows).toStrictEqual([
		{ allergies: ["nuts", "milk"], arrives: new Date("2026-12-31T17:30:00Z"), fee: 1250, group: 7, phone: "1712345" },
	]);
	expect(found.says).toStrictEqual(["3 Allergies: Write one or more of Milk, Nuts, with commas between, or leave it empty"]);
	expect(found.numbers).toStrictEqual(["Phone"]);
});

sheetStory.it(
	"what nobody can know is asked once for the whole file, unless one line is clear, and a phone number is none",
	[],
	function* ({ reads }) {
		const Member = rowsOf({ fee: Schema.Number, phone: Schema.String, since: Day });
		const file = 'Phone,Fee,Since\n555.123.4567,"1,200",03/04/2026\n555.123.4568,"2,300",05/06/2026\n';
		function members(text: string, answers = {}) {
			return Effect.map(
				reads(Member, (row) => [row.phone("Phone"), row.fee("Fee"), row.since("Since")], text, answers),
				({ asks, rows }) => (rows.length === 0 ? [asks] : rows.map(({ fee, since }) => [fee, since])),
			);
		}

		yield* outcomes([
			["nothing is clear", () => members(file), [{ decimal: "1,200", first: "03/04/2026" }]],
			[
				"the person has answered",
				() => members(file, { decimal: ".", first: "month" }),
				[
					[1200, "2026-03-04"],
					[2300, "2026-05-06"],
				],
			],
			[
				"one line is clear",
				() => members(`${file}1,"1,000.50",13/01/2026\n`),
				[
					[1200, "2026-04-03"],
					[2300, "2026-06-05"],
					[1000.5, "2026-01-13"],
				],
			],
		]);
	},
);

sheetStory.it("a column that is missing or there twice is asked for, and the one she calls otherwise is named", [], function* ({ reads }) {
	const Nick = rowsOf({ name: Schema.String, nick: Schema.NullOr(Schema.String) });
	expect((yield* reads(Nick, (row) => [row.name("Full name"), row.nick("Name")], "Name;Age\nAda;3\n")).open).toStrictEqual(["Full name"]);

	const Phone = rowsOf({ phone: Schema.NullOr(Schema.String) });
	expect((yield* reads(Phone, (row) => [row.phone("Phone")], "Phone;Phone\n1;2\n")).open).toStrictEqual(["Phone"]);

	const Payer = rowsOf({ name: Schema.String, paid: Schema.Boolean });
	const unpaid = yield* reads(Payer, (row) => [row.name("Name"), row.paid("Paid")], "Name;bezahlt\nAda;ja\n");
	expect([unpaid.open, unpaid.left]).toStrictEqual([["Paid"], ["bezahlt"]]);
});

sheetStory.it("a column that the file lacks is absent from the row, so the command keeps what it knows", [], function* ({ reads }) {
	const Article = rowsOf({ code: Schema.String, shelf: Schema.optionalKey(Schema.String) });
	function articles(text: string) {
		return Effect.map(
			reads(Article, (row) => [row.code("Code"), row.shelf("Shelf")], text),
			({ rows }) => rows,
		);
	}

	yield* outcomes([
		["no shelves in the file", () => articles("Code\nA\n"), [{ code: "A" }]],
		[
			"an empty shelf",
			() => articles("Code,Shelf\nA,\nB,2\n"),
			[
				{ code: "A", shelf: "" },
				{ code: "B", shelf: "2" },
			],
		],
	]);
});

sheetStory.it("commas in a text don't part the columns, and one that does is told", [], function* ({ reads }) {
	const Booking = rowsOf({ sum: Schema.Number, text: Schema.String });
	function bookings(text: string) {
		return Effect.map(
			reads(Booking, (row) => [row.text("Text"), row.sum("Sum")], text),
			({ rows, says }) => [...rows.map(({ sum }) => sum), ...says],
		);
	}

	yield* outcomes([
		["semicolons part the columns", () => bookings("Text;Sum\nRent, January, House 3, EG;-480,00\nGas, Power;-2,00\n"), [-480, -2]],
		["a comma too many", () => bookings("Text,Sum\nRent, January,7\nGas,8\n"), [8, "2 : This line has more cells than there are headings"]],
	]);
});

sheetStory.it("a name that stands there twice is told at its line, beside every other fault", [], function* ({ reads }) {
	const Guests = rowsOf({ name: Schema.String, seats: Schema.Int }).check(
		Schema.makeFilter((guests) =>
			guests.flatMap(({ name }, place) =>
				guests.findIndex((each) => each.name === name) < place ? [{ issue: "Is on the list already", path: [place, "name"] }] : [],
			),
		),
	);
	const found = yield* reads(Guests, (guest) => [guest.name("Name"), guest.seats("Seats")], "Name;Seats\nAda;1\n\nBen;many\nAda;2\n");

	expect(found.rows).toStrictEqual([{ name: "Ada", seats: 1 }]);
	expect(found.says).toStrictEqual(["4 Seats: Enter a number", "5 Name: Is on the list already"]);
});

sheetStory.it("remarks without a heading and lines above the headings stay out, and a zero in front stays", [], function* ({ reads }) {
	const Member = rowsOf({ mail: Schema.String, name: Schema.String });
	const found = yield* reads(
		Member,
		(row) => [row.name("Name"), row.mail("Mail")],
		'From:;="2026-12-01"\nName;Mail;\n="007";a@b;\nKim;\u200Bk@b\u00A0;pays in cash\n',
	);

	expect(found.left).toStrictEqual(["Column C"]);
	expect(found.rows).toStrictEqual([
		{ mail: "a@b", name: "007" },
		{ mail: "k@b", name: "Kim" },
	]);
});

sheetStory.it("months by name, a zone beside the time and a bookkeeper's amounts are read as they are meant", [], function* ({ reads }) {
	const Visit = rowsOf({
		allergies: Schema.Array(Schema.Literals(["milk"])),
		at: Schema.Date,
		day: Schema.NullOr(Day),
		fee: Schema.NullOr(Schema.Int),
	});
	const file = [
		"At;Day;Fee;Allergies",
		"2026/12/01 3:45:12 PM GMT+1;3. März 2026;1.250,-;none",
		"Mar 10, 2026, 6:03:02 PM;31-Dec-26;(45,00);-",
		"2026-12-01T10:00:00Z;0/0/00;85.-;Milk",
	];
	const found = yield* reads(
		Visit,
		(row) => [row.at("At", { zone: "UTC" }), row.day("Day"), row.fee("Fee", euros), row.allergies("Allergies", { milk: "Milk", null: "none" })],
		file.join("\n"),
	);

	expect(found.rows).toStrictEqual([
		{ allergies: [], at: new Date("2026-12-01T14:45:00Z"), day: "2026-03-03", fee: 125_000 },
		{ allergies: [], at: new Date("2026-03-10T18:03:00Z"), day: "2026-12-31", fee: -4500 },
		{ allergies: ["milk"], at: new Date("2026-12-01T10:00:00Z"), day: null, fee: 8500 },
	]);
});

sheetStory.it("a class is found by its name, never by the id of another, and two of one name by nobody", [], function* ({ reads }) {
	const classes = [
		[7, "2"],
		[2, "3"],
		[3, "4"],
		[4, "4"],
	] as const;
	const found = yield* reads(rowsOf({ group: Schema.Number }), (row) => [row.group("Class", classes)], "Class\n2\n3\n4\n7\n");

	expect(found.rows).toStrictEqual([{ group: 7 }, { group: 2 }]);
	expect(found.says).toStrictEqual(["4 Class: More than one is called 4", "5 Class: Write one of 2, 3, 4, 4"]);
});

sheetStory.it("an amount with its sign and a minus behind is read, and tells how the file writes decimals", [], function* ({ reads }) {
	function fees(text: string) {
		return Effect.map(
			reads(rowsOf({ fee: Schema.Int }), (row) => [row.fee("Fee", euros)], text),
			({ asks, rows }) => (rows.length === 0 ? [asks] : rows.map(({ fee }) => fee)),
		);
	}

	yield* outcomes([
		["one amount has cents", () => fees("Fee;Note\n1.250 €;\n1.250-;\n12,50 €;\n"), [125_000, -125_000, 1250]],
		["nothing is clear", () => fees("Fee\n1.250-\n"), [{ decimal: "1.250-" }]],
	]);
});

sheetStory.it("an amount in another currency is no amount of ours", [], function* ({ reads }) {
	const file = "Fee;Note\n€ -4,80;\n12 Euro;\n$12.50;\n12,50 USD;\n12 € 50;\n";
	const found = yield* reads(rowsOf({ fee: Schema.Int }), (row) => [row.fee("Fee", euros)], file);

	expect(found.rows).toStrictEqual([{ fee: -480 }, { fee: 1200 }]);
	expect(found.says).toStrictEqual([4, 5, 6].map((line) => `${line} Fee: Write an amount in EUR with at most 2 decimals`));
});

sheetStory.it("a day that no calendar has, an hour too many and a percentage of nothing need a repair", [], function* ({ reads }) {
	const Shift = rowsOf({ day: Day, part: Schema.Number, starts: Schema.String.annotate({ format: "time" }) });
	const found = yield* reads(Shift, (shift) => [shift.day("Day"), shift.part("Part"), shift.starts("Starts")], [
		["Day", "Part", "Starts"],
		["31.02.2026", 1, "09:00"],
		["28.02.2026", { shown: "12.5%", value: 0.125 }, "09:00"],
		["28.02.2026", 1, "25:00"],
		["T".repeat(100_000), 1, "09:00"],
	]);

	expect(found.says).toStrictEqual([
		"2 Day: No calendar has this day",
		"3 Part: Write it as a plain number, without the %",
		"4 Starts: Write the time as 18:30",
		"5 Day: This does not look right",
	]);
});

sheetStory.it("the lines of a Google sheet in which only an empty tick stands are no rows", [], function* ({ reads }) {
	const Payer = rowsOf({ name: Schema.String, paid: Schema.Boolean });
	const found = yield* reads(Payer, (row) => [row.name("Name"), row.paid("Paid")], [
		["Name", "Paid"],
		["Ada", false],
		["", false],
		["", false],
	]);

	expect([found.rows, found.says]).toStrictEqual([[{ name: "Ada", paid: false }], []]);
});
