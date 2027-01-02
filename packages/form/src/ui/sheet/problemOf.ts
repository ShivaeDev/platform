import { MOST_SENT } from "@shivaedev/contract/MostSent.ts";
import { leftOut } from "#ui/sheet/headingsOf.ts";
import type { Sheet } from "#ui/sheet/Line.ts";
import type { Told } from "#ui/sheet/Opened.ts";
import { isOpen, takenTwice } from "#ui/sheet/places.ts";
import type { Wanted } from "#ui/sheet/readLine.ts";
import type { Found } from "#ui/sheet/readRows.ts";
import { counted, listed } from "#ui/sheet/spoken.ts";

// The other fields of the form, and what an RPC writes around them.
const BESIDE_ROWS = 48 * 1024;

// Why the columns are not all known yet.
export function unplaced({ columns }: Wanted, file: string, { lines }: Sheet, { head, places }: Told) {
	const hasOthers = leftOut(lines, { head, places }).length > 0;
	const open = columns.filter((column) => isOpen(column, places[column.path], hasOthers));
	if (open.length > 0) {
		return `Say which column of ${file} holds ${listed(open.map(({ name }) => name))}`;
	}
	const twice = takenTwice(columns, places);
	return twice.length > 0 ? `${listed(twice.map(({ name }) => name))} take the same column of ${file}` : undefined;
}

export function unsent({ row: { most } }: Wanted, file: string, { broken, count, rows, unclear, wrong }: Found, { leavesOut }: Told) {
	if (Object.keys(unclear).length > 0) {
		return `Say what ${listed(Object.values(unclear).map((words) => words.replace(/(?<=\d)T\d.*$/u, "")))} in ${file} means`;
	}
	if (count === 0) {
		return `${file} has no lines below its headings`;
	}
	if (broken.length > 0 && !leavesOut) {
		return `${broken.length} of ${counted(count)} in ${file} ${broken.length === 1 ? "needs" : "need"} a repair`;
	}
	if (rows.length > most) {
		return `${file} has ${rows.length} rows, and at most ${most} can come in at once. Split it into several files`;
	}
	if (wrong !== "") {
		return wrong;
	}
	return new Blob([JSON.stringify(rows)]).size > MOST_SENT - BESIDE_ROWS
		? `${file} is too large to come in at once. Split it into several files`
		: undefined;
}
