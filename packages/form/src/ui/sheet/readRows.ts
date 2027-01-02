import { defaultsOf } from "#adapters/defaultsOf.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { byLine, ofTheList } from "#ui/sheet/byLine.ts";
import { type Cell, isEmpty, shownIn } from "#ui/sheet/Cell.ts";
import { type Kind, kindOf } from "#ui/sheet/cells/kindOf.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Fault } from "#ui/sheet/Fault.ts";
import type { Line, Sheet } from "#ui/sheet/Line.ts";
import { noRow } from "#ui/sheet/noRow.ts";
import type { Told } from "#ui/sheet/Opened.ts";
import { NOT_HERE, type Places } from "#ui/sheet/places.ts";
import { cellAt, readLine, type Unclear, type Wanted } from "#ui/sheet/readLine.ts";
import { writingOf } from "#ui/sheet/written/writingOf.ts";
import { isInside } from "#ui/state/Drawn.ts";

export interface Found {
	readonly broken: readonly number[];
	readonly count: number;
	readonly faults: readonly Fault[];
	// The line in the file of each row, since a row that the server refuses is known by its place among them.
	readonly from: readonly number[];
	readonly numbers: readonly string[];
	readonly others: number;
	readonly rows: readonly Values[];
	readonly timesLeft: readonly string[];
	readonly unclear: Unclear;
	readonly wrong: string;
}

function textsOf(columns: readonly Column[], lines: readonly Line[], places: Places, kinds: readonly Kind[]) {
	const own = columns.filter(({ plan }) => kinds.includes(kindOf(plan))).map(({ path }) => places[path] ?? NOT_HERE);
	return lines.flatMap(({ cells }) => own.map((place) => cells[place])).filter((cell) => typeof cell === "string");
}

function keepsNumbers({ money, plan, words }: Column) {
	return kindOf(plan) === "text" && words === undefined && money === undefined;
}

function firstOf(all: readonly Unclear[]): Unclear {
	const [decimal, first, swapped] = (["decimal", "first", "swapped"] as const).map((kind) => all.find((each) => each[kind] !== undefined)?.[kind]);
	return { ...(decimal !== undefined && { decimal }), ...(first !== undefined && { first }), ...(swapped !== undefined && { swapped }) };
}

// Google Sheets puts an empty tick into every line of a column of ticks, down to the end of the sheet.
function says(cell: Cell) {
	return !isEmpty(cell) && shownIn(cell).toLowerCase() !== "false";
}

export function readRows(
	wanted: Wanted,
	{ isText, lines }: Pick<Sheet, "isText" | "lines">,
	{ answers, head, places, refused }: Omit<Told, "leavesOut" | "sheet">,
): Found {
	const { columns, row } = wanted;
	const below = lines.slice(head + 1).filter((line) => columns.some((column) => says(cellAt(line, places, column))));
	const others = lines.slice(head + 1).filter(({ cells }) => cells.some(says)).length - below.length;
	const writing = writingOf(textsOf(columns, below, places, ["number"]), textsOf(columns, below, places, ["day", "moment"]), answers);
	function faultsIn(line: Line, wrong: Readonly<Record<string, string>> = {}): readonly Fault[] {
		return Object.entries(wrong).map(([path, words]) => {
			const column = columns.find((each) => isInside(path, each.path));
			return { cell: column === undefined ? "" : shownIn(cellAt(line, places, column)), column: column?.name ?? "", line: line.at, words };
		});
	}
	const readLines = below.map((line) => {
		const none = noRow(line, lines[head], isText);
		if (none !== undefined) {
			return { faults: [{ ...none, column: "", line: line.at }], input: {}, line, timesLeft: [], unclear: {} };
		}
		const { wrong, ...found } = readLine(wanted, line, places, writing, defaultsOf(row.plan));
		return { ...found, faults: faultsIn(line, { ...wrong, ...refused[line.at] }), line };
	});
	const right = readLines.filter((each) => each.faults.length === 0);
	const together = row.acceptsAll(right.map(({ input }) => input));
	const twice = byLine(
		together,
		right.map(({ line }) => line.at),
	);
	const whole = right.filter(({ line }) => twice[line.at] === undefined);
	const faults = readLines.flatMap((each) => (each.faults.length > 0 ? each.faults : faultsIn(each.line, twice[each.line.at])));
	return {
		broken: [...new Set(faults.map(({ line }) => line))],
		count: below.length,
		faults,
		from: whole.map(({ line }) => line.at),
		numbers: columns
			.filter((column) => keepsNumbers(column) && below.some((line) => typeof cellAt(line, places, column) === "number"))
			.map(({ name }) => name),
		others,
		rows: whole.map(({ input }) => input),
		timesLeft: [...new Set(right.flatMap((each) => each.timesLeft))],
		unclear: firstOf(readLines.map(({ unclear }) => unclear)),
		wrong: ofTheList(together),
	};
}
