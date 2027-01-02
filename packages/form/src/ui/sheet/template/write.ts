import { escaped, textCell } from "@shivaedev/table/file/cellOf.ts";
import { HEAD, MAIN, packed } from "@shivaedev/table/file/packed.ts";
import { kindOf } from "#ui/sheet/cells/kindOf.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import { letter } from "#ui/sheet/headingsOf.ts";
import { CHECK } from "#ui/sheet/notesOn.ts";
import type { Wanted } from "#ui/sheet/readLine.ts";
import { checkOf, LISTS, LOOKS_RIGHT, wordsAt } from "#ui/sheet/template/checkOf.ts";
import { type Rule, ruleOf } from "#ui/sheet/template/ruleOf.ts";
import { LOOKS, STYLES } from "#ui/sheet/template/Styles.ts";

const FIRST_LINE = 3;
const MOST_LINES = 5000;
const WIDTH = 18;
const CHECK_WIDTH = 60;
const LINE_HEIGHT = 15;
// Excel refuses a file in which the words of a rule are longer.
const LONGEST_SAID = 200;

function lookOf({ money, plan, words }: Column) {
	const kind = words === undefined ? kindOf(plan) : "text";
	if (kind === "number") {
		return money === undefined ? LOOKS.plain : LOOKS.money;
	}
	return kind === "day" || kind === "moment" ? LOOKS[kind] : LOOKS.text;
}

function short(words: string) {
	return words.length > LONGEST_SAID ? `${words.slice(0, LONGEST_SAID)}…` : words;
}

function listsOf(rules: readonly Rule[]) {
	const columns = rules.map(({ name, words, wrong }) => [`${name}: ${short(wrong)}. `, ...words]);
	const lines = Array.from({ length: Math.max(...columns.map(({ length }) => length)) }, (_, line) =>
		columns.map((cells) => textCell(cells[line] ?? "", 0)),
	);
	return `${HEAD}<worksheet xmlns="${MAIN}"><sheetData>${lines.map((cells) => `<row>${cells.join("")}</row>`).join("")}</sheetData></worksheet>`;
}

function offersOf(rules: readonly Rule[], last: number) {
	const offers = rules.flatMap(({ hint, shown }, place) => {
		const column = letter(place);
		return shown === 0
			? []
			: [
					`<dataValidation type="list" allowBlank="1" showErrorMessage="1" error="${escaped(short(hint))}" sqref="${column}${FIRST_LINE}:${column}${last}"><formula1>${wordsAt(place, shown)}</formula1></dataValidation>`,
				];
	});
	return offers.length === 0 ? "" : `<dataValidations count="${offers.length}">${offers.join("")}</dataValidations>`;
}

function sheetOf(columns: readonly Column[], rules: readonly Rule[], lines: number) {
	const check = letter(columns.length);
	const last = FIRST_LINE + lines - 1;
	const checked = `${check}${FIRST_LINE}:${check}${last}`;
	const looks = [...columns.map(lookOf), LOOKS.plain];
	const widths = looks.map(
		(look, at) => `<col min="${at + 1}" max="${at + 1}" width="${at === columns.length ? CHECK_WIDTH : WIDTH}" style="${look}" customWidth="1"/>`,
	);
	const height = LINE_HEIGHT * Math.max(...rules.map(({ hint }) => Math.ceil(short(hint).length / (WIDTH - 4))));
	const hints = [
		...rules.map(({ hint }) => textCell(short(hint), LOOKS.hint)),
		textCell("Excel looks over each line here. The app looks once more.", LOOKS.hint),
	];
	const names = [...columns.map(({ name }) => name), CHECK].map((name) => textCell(name, LOOKS.heading));
	const checks = Array.from({ length: lines }, (_, at) => {
		const shared = at === 0 ? ` ref="${checked}" si="0">${escaped(checkOf(rules, FIRST_LINE))}</f>` : ' si="0"/>';
		return `<row r="${FIRST_LINE + at}"><c r="${check}${FIRST_LINE + at}" t="str"><f t="shared"${shared}<v></v></c></row>`;
	});
	return [
		`${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A${FIRST_LINE}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${FIRST_LINE}" sqref="A${FIRST_LINE}"/></sheetView></sheetViews>`,
		`<cols>${widths.join("")}</cols><sheetData><row r="1" ht="${height}" customHeight="1">${hints.join("")}</row><row r="2">${names.join("")}</row>${checks.join("")}</sheetData>`,
		`<conditionalFormatting sqref="${checked}"><cfRule type="expression" dxfId="0" priority="1"><formula>AND(${check}${FIRST_LINE}&lt;&gt;"",${check}${FIRST_LINE}&lt;&gt;"${LOOKS_RIGHT}")</formula></cfRule></conditionalFormatting>`,
		`${offersOf(rules, last)}</worksheet>`,
	].join("");
}

// An empty list with the headings that the form looks for, what goes below each, and a last column that tells in Excel what the form would refuse.
export function writeTemplate(wanted: Wanted) {
	const { columns, row } = wanted;
	const rules = columns.map((column) => ruleOf(wanted, column));
	return packed(
		[
			{ isHidden: false, name: "Sheet1", xml: sheetOf(columns, rules, Math.min(row.most, MOST_LINES)) },
			{ isHidden: true, name: LISTS, xml: listsOf(rules) },
		],
		STYLES,
	);
}
