import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rowsOf } from "#test/imports/rowsOf.ts";
import { type Cells, sheetStory } from "#test/imports/sheetStory.ts";
import { cellFile } from "#test/imports/workbookFile.ts";

const Code = rowsOf({ value: Schema.String });
const Fee = rowsOf({ value: Schema.Number });

sheetStory.it("a cell that Excel changed or never worked out is told and not saved as it stands", [], function* ({ reads }) {
	function codes(file: string | Uint8Array) {
		return reads(Code, (row) => [row.value("Value")], file);
	}

	const zip = yield* codes(yield* cellFile("", "<v>8005</v>", "00000"));
	expect(zip.rows).toStrictEqual([{ value: "08005" }]);
	const changed = [
		["", "<v>46115</v>", "d\\-mmm", "Excel made a day"],
		["", "<v>1234567890123450</v>", "0", "15 digits"],
		['t="e"', "<v>#N/A</v>", "0", "could not work this out"],
		['t="s"', "<v>7</v>", "0", "lost what stands here"],
	] as const;
	for (const [attributes, inside, format, words] of changed) {
		const { says } = yield* codes(yield* cellFile(attributes, inside, format));
		expect(says[0]).toContain(words);
	}
	const [long, narrow] = (yield* codes("Value;x\n4,00638E+12;\n########;\n")).says;
	expect(long).toContain("cut a long number");
	expect(narrow).toContain("too narrow");

	const formula = yield* reads(Fee, (row) => [row.value("Value")], yield* cellFile("", "<f>A1</f>"));
	expect(formula.says[0]).toContain("without its result");
});

sheetStory.it("a percentage and a length of time are read in the unit of the field", [], function* ({ reads }) {
	const Share = rowsOf({ value: Schema.Number.check(Schema.isBetween({ maximum: 100, minimum: 0 }, { unit: "%" })) });
	const Minutes = rowsOf({ value: Schema.Int.check(Schema.isBetween({ maximum: 9999, minimum: 0 }, { unit: "min" })) });

	expect((yield* reads(Share, (row) => [row.value("Value")], yield* cellFile("", "<v>0.125</v>", "0.0%"))).rows).toStrictEqual([{ value: 12.5 }]);
	const length = yield* cellFile("", "<v>1.1041666666666667</v>", "[h]:mm");
	expect((yield* reads(Minutes, (row) => [row.value("Value")], length)).rows).toStrictEqual([{ value: 1590 }]);
});

sheetStory.it("a day keeps its date beside a time, and one clear line tells how all are written", [], function* ({ reads }) {
	function days(file: string | Uint8Array) {
		return Effect.map(
			reads(rowsOf({ value: Day }), (row) => [row.value("Value")], file),
			({ rows, says }) => [...rows.map(({ value }) => value), ...says],
		);
	}
	const late = yield* cellFile("", "<v>46387.99977</v>", "dd.mm.yyyy hh:mm");
	const mac = yield* cellFile("", "<v>44925</v>", "dd.mm.yyyy", '<workbookPr date1904="1"/>');
	const never = yield* cellFile("", "<v>9e99</v>", "dd.mm.yyyy");

	yield* outcomes([
		["a minute before midnight", () => days(late), ["2026-12-31"]],
		["a file from an old Mac", () => days(mac), ["2026-12-31"]],
		["a number that is no day", () => days(never), ["2 Value: No day has this number. Write the day again"]],
		["days as people write them", () => days("Value\n01.03.75\n1/3/26\n31/12/26\n"), ["1975-03-01", "2026-03-01", "2026-12-31"]],
	]);
});

sheetStory.it("only numbers tell how a file writes its decimals", [], function* ({ reads }) {
	const Booking = Schema.Array(Schema.Struct({ since: Day, value: Schema.Number }));
	const unclear = yield* reads(Booking, (row) => [row.value("Value"), row.since("Since")], "Value;Since\n1.250;31.12.2026\n");

	expect(unclear.says[0]).toContain("thousands or decimals");
	expect((yield* reads(Fee, (row) => [row.value("Value")], "Value;x\n1.250;\n3,5;\n")).rows).toStrictEqual([{ value: 1250 }, { value: 3.5 }]);
	const seats = yield* reads(rowsOf({ value: Schema.Int }), (row) => [row.value("Value")], "Value\n1.250\n900\n");
	expect(seats.says[0]).toContain("thousands or decimals");
});

sheetStory.it("several words in one cell part at the strongest sign, and a cell without any holds none", [], function* ({ reads }) {
	const cells: Cells = [["Value"], ["nuts, milk"], ["nuts\nmilk, warm"], ["-"]];

	expect((yield* reads(rowsOf({ value: Schema.Array(Schema.String) }), (row) => [row.value("Value")], cells)).rows).toStrictEqual([
		{ value: ["nuts", "milk"] },
		{ value: ["nuts", "milk, warm"] },
		{ value: [] },
	]);
});
