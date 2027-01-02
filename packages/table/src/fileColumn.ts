import { plainCell } from "#file/plainCell.ts";
import { readings, type Shown } from "#file/readings.ts";
import type { Cell } from "#ReadColumn.ts";
import type { SheetCell } from "#SheetCell.ts";

const SCALES = [
	{ inFile: (value: number) => value, percent: false, shown: (value: number) => value },
	{ inFile: (value: number) => value, percent: true, shown: (value: number) => value * 100 },
	{ inFile: (value: number) => value / 100, percent: false, shown: (value: number) => value / 100 },
];
type Scale = (typeof SCALES)[number];

// Excel takes about 200 in a file, so words of their own beside each number are a text.
const MOST_FORMATS = 20;

function fitting<M>({ percent, shown }: Scale, { text, value }: Cell<M>) {
	return readings(text).find(
		({ after, decimals, number }) =>
			(!percent || after.trim() === "%") && Math.abs(shown(Number(value)) - number) <= 0.5 * 10 ** -decimals + 1e-9 * Math.abs(number),
	);
}

function quoted(words: string) {
	return words === "" ? "" : `"${words.replaceAll('"', "")}"`;
}

function formatsOf(found: readonly Shown[], { percent }: Scale) {
	const decimals = Math.max(...found.map((each) => each.decimals));
	const number = `${found.some(({ groups }) => groups) ? "#,##0" : "0"}${decimals > 0 ? `.${"0".repeat(decimals)}` : ""}`;
	return ({ after, before }: Shown) => (percent ? `${number}%` : `${quoted(before)}${number}${quoted(after)}`);
}

// A number stays a number where the whole column agrees on what its words say, and else the file holds the words.
export function fileColumn<M>(cells: readonly Cell<M>[]): readonly SheetCell[] {
	const numbers = cells.filter(({ value }) => typeof value === "number");
	if (numbers.every(({ text, value }) => text === `${value}`)) {
		return cells.map((cell) => (typeof cell.value === "number" ? cell.value : plainCell(cell)));
	}
	const said = numbers.filter(({ text }) => /\d/u.test(text));
	const scale = said.length === 0 ? undefined : SCALES.find((each) => said.every((cell) => fitting(each, cell) !== undefined));
	if (scale === undefined) {
		return cells.map(plainCell);
	}
	const found = cells.map((cell) => (typeof cell.value === "number" ? fitting(scale, cell) : undefined));
	const formatOf = formatsOf(
		found.filter((each) => each !== undefined),
		scale,
	);
	const formats = found.map((each) => (each === undefined ? undefined : formatOf(each)));
	return cells.map((cell, place) => {
		const format = formats[place];
		return format === undefined || new Set(formats).size > MOST_FORMATS ? plainCell(cell) : { format, value: scale.inFile(Number(cell.value)) };
	});
}
