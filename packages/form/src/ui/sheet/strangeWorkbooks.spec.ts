import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rowsOf } from "#test/imports/rowsOf.ts";
import { sheetStory } from "#test/imports/sheetStory.ts";
import { workbookFile } from "#test/imports/workbookFile.ts";

for (const [name, rows] of [
	["two cells in one place", '<row r="1"><c r="A1"><v>1</v></c><c r="A1"><v>2</v></c></row>'],
	["a column that no sheet has", '<row r="1"><c r="ZZZZZZ1"><v>1</v></c></row>'],
	["two lines with one number", '<row r="2"><c><v>1</v></c></row><row r="2"><c><v>2</v></c></row>'],
] as const) {
	sheetStory.it(`a file with ${name} is refused, and none of it is lost in silence`, [], function* ({ opens }) {
		expect(yield* opens(yield* workbookFile(rows))).toBe("Unreadable");
	});
}

sheetStory.it("the last line and the last column of a sheet cost nothing", [], function* ({ opens }) {
	const rows = '<row r="1"><c r="A1"><v>1</v></c><c r="XFD1" s="1"/></row><row r="1048576"><c r="A1048576"><v>2</v></c></row>';

	expect(yield* opens(yield* workbookFile(rows))).toMatchObject([
		{
			lines: [
				{ at: 1, cells: [1] },
				{ at: 1_048_576, cells: [2] },
			],
		},
	]);
});

sheetStory.it("a fee that is joined for a family is the fee of no child, and a joined team counts for each", [], function* ({ reads }) {
	const rows = [
		'<row r="1"><c r="A1" t="inlineStr"><is><t>Team</t></is></c><c r="B1" t="inlineStr"><is><t>Fee</t></is></c></row>',
		'<row r="2"><c r="A2"><v>7</v></c><c r="B2"><v>300</v></c></row><row r="3"><c r="C3"><v>1</v></c></row>',
		'<row r="4"><c r="A4"><v>8</v></c><c r="B4"><v>100</v></c></row>',
	];
	const merged = '<mergeCells><mergeCell ref="A2:A3"/><mergeCell ref="B2:B3"/></mergeCells>';
	const Child = rowsOf({ fee: Schema.Number, team: Schema.String });
	const found = yield* reads(Child, (row) => [row.team("Team"), row.fee("Fee")], yield* workbookFile(rows.join(""), { merged }));

	expect(found.rows).toStrictEqual([{ fee: 100, team: "8" }]);
	expect(found.says.map((words) => words.split(":")[0])).toStrictEqual(["2 Fee", "3 Fee"]);
});

sheetStory.it("every sheet that nobody hid is there, whatever the file calls its links", [], function* ({ opens }) {
	const row = '<row r="1"><c r="A1"><v>1</v></c></row>';
	const hidden = workbookFile(row, { prefix: "x", sheets: '<sheet name="Old" state="hidden" x:id="r1"/><sheet name="New" x:id="r2"/>' });
	const both = workbookFile(row, { sheets: '<sheet name="A" r:id="r1"/><sheet name="B" r:id="r2"/>' });

	const [news, all] = [yield* opens(yield* hidden), yield* opens(yield* both)];
	expect(news).toMatchObject([{ name: "New" }]);
	expect(all).toMatchObject([{ name: "A" }, { name: "B" }]);
});

sheetStory.it("a cell that adds up its own column marks a total, and a sum of other cells is a number", [], function* ({ opens }) {
	const sums = ["B2:B9", "C1:E1", "Other!B2:B9"].map((area, at) => `<row r="${at + 1}"><c r="B${at + 1}"><f>SUM(${area})</f><v>7</v></c></row>`);

	expect(yield* opens(yield* workbookFile(sums.join("")))).toMatchObject([
		{ lines: [{ cells: ["", { value: "7", wrong: "This line adds up the others" }] }, { cells: ["", 7] }, { cells: ["", 7] }] },
	]);
});

sheetStory.it("a team that stands once beside several lines is said of each, and hidden lines are known", [], function* ({ opens }) {
	const rows = '<row r="1"><c r="A1"><v>7</v></c><c r="B1"><v>1</v></c></row><row r="2" hidden="1"><c r="B2"><v>2</v></c></row>';
	const merged = '<mergeCells><mergeCell ref="A1:A2"/></mergeCells>';

	expect(yield* opens(yield* workbookFile(rows, { merged }))).toMatchObject([
		{
			lines: [
				{ cells: [{ shared: true, value: 7 }, 1], hidden: false },
				{ cells: [{ shared: true, value: 7 }, 2], hidden: true },
			],
		},
	]);
});

const WIDE = '<row><c r="XFD1" t="b"/></row>';
const ONE = "<row><c><v>1</v></c></row>";
for (const [name, file] of [
	["a cell at the far right of many lines", workbookFile(WIDE.repeat(200))],
	["one long text in every cell", workbookFile(`<row>${'<c t="s"><v>0</v></c>'.repeat(100)}</row>`.repeat(100), { shared: "T".repeat(32_000) })],
	[
		"the same lines joined again and again",
		workbookFile(ONE.repeat(2000), { merged: `<mergeCells>${'<mergeCell ref="A1:A2000"/>'.repeat(1000)}</mergeCells>` }),
	],
	["one sheet under two names", workbookFile(ONE, { sheets: '<sheet name="A" r:id="r1"/><sheet name="B" r:id="r1"/>' })],
	["far more spaces than letters", Effect.suspend(() => workbookFile(ONE, { shared: " ".repeat(70 * 1024 * 1024) }))],
	["formats that nobody can read", workbookFile(ONE, { styles: "<" })],
] as const) {
	sheetStory.it(`a stranger's small file never holds the page up: ${name}`, [], function* ({ opens }) {
		expect(yield* opens(yield* file)).toBe("Unreadable");
	});
}

sheetStory.it("a file that is no list says what it is and what helps", [], function* ({ refuses }) {
	const oldExcel = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]);
	yield* outcomes([
		["a PDF", () => refuses("%PDF-1.7"), "This is no Excel or CSV file. Save your list as .xlsx and choose that."],
		[
			"an old Excel file",
			() => refuses(oldExcel),
			"This is an old Excel file, or one with a password. Save it as .xlsx without a password and choose that.",
		],
		["a web page", () => refuses("<table>"), "This file is a web page with the name of a table. Open it in Excel, save it as .xlsx and choose that."],
		["nothing", () => refuses(""), "This file is empty."],
	]);
});

sheetStory.it("an umlaut survives every way in which Excel writes a CSV, and a doubtful one is shown", [], function* ({ opens }) {
	const utf16 = new Uint8Array([0xff, 0xfe, ...new Uint8Array(Uint16Array.from("Jürgen", (letter) => letter.charCodeAt(0)).buffer)]);
	const windows = Uint8Array.from("Jürgen", (letter) => letter.charCodeAt(0));

	const [sure, unsure] = [yield* opens(utf16), yield* opens(windows)];
	expect(sure).toMatchObject([{ lines: [{ cells: ["Jürgen"] }], unsure: [] }]);
	expect(unsure).toMatchObject([{ lines: [{ cells: ["Jürgen"] }], unsure: ["Jürgen"] }]);
});
