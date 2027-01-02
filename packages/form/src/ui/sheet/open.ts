import { Effect, Equal } from "effect";
import { byLine } from "#ui/sheet/byLine.ts";
import { shownIn } from "#ui/sheet/Cell.ts";
import { FIRST_LINES, findHeadings, findSheet, headingsAt, NO_HEADINGS } from "#ui/sheet/findHeadings.ts";
import { keepPicks, picksBefore } from "#ui/sheet/keptPicks.ts";
import type { Sheet } from "#ui/sheet/Line.ts";
import { notesOn } from "#ui/sheet/notesOn.ts";
import type { Opened, Said, Told } from "#ui/sheet/Opened.ts";
import { picksOf, unnamedIn } from "#ui/sheet/picksOf.ts";
import { unplaced, unsent } from "#ui/sheet/problemOf.ts";
import { questionsOn } from "#ui/sheet/questionsOn.ts";
import { readSheet } from "#ui/sheet/read.ts";
import type { Wanted } from "#ui/sheet/readLine.ts";
import { readRows } from "#ui/sheet/readRows.ts";
import { exampleOf, lastOf } from "#ui/sheet/shownRow.ts";
import { repairsIn } from "#ui/sheet/spoken.ts";

const LONGEST = 60;
const NO_SHEET: Sheet = { isText: false, lines: [], name: "", unsure: [] };

function headingChoices({ lines }: Sheet): Opened["headings"] {
	const first = lines.slice(0, FIRST_LINES).map(({ at, cells }, place) => {
		const words = cells.map(shownIn).filter((cell) => cell !== "");
		return [place, `Line ${at}: ${words.join(", ").slice(0, LONGEST)}`] as const;
	});
	return [...first, [NO_HEADINGS, "This file has no headings"]];
}

function opens(wanted: Wanted, { file, sheets }: Pick<Opened, "file" | "sheets">, told: Told): Opened {
	const { columns } = wanted;
	const sheet = sheets[told.sheet] ?? NO_SHEET;
	const found = readRows(wanted, sheet, told);
	const unnamed = told.isKnown ? [] : unnamedIn(columns, sheet, told);
	const unknown = unplaced(wanted, file, sheet, told);
	const questions = unknown === undefined ? questionsOn(file, found, told.answers) : [];
	const problem = unknown ?? unsent(wanted, file, found, told);
	const isRead = unknown === undefined && questions.length === 0;
	return {
		asked: picksOf(unnamed, sheet, told),
		broken: isRead ? found.broken : [],
		example: problem === undefined ? exampleOf(columns, found) : null,
		file,
		from: found.from,
		headings: headingChoices(sheet),
		isLost: unnamed.length === columns.length,
		isRead,
		notes: isRead ? [...(problem === undefined ? lastOf(columns, found) : []), ...notesOn(wanted, sheet, found, told)] : [],
		others: picksOf(
			columns.filter((column) => !unnamed.includes(column)),
			sheet,
			told,
		),
		problem,
		questions,
		repairs: isRead ? repairsIn(found.faults) : [],
		rows: found.rows,
		sheets,
		told,
	};
}

function toldBy({ columns }: Wanted, { from, sheets, told }: Opened, said: Said): Told {
	const anew = { answers: {}, isKnown: false, leavesOut: false, refused: {} };
	if ("sheet" in said) {
		return { ...anew, ...findHeadings(sheets[said.sheet]?.lines ?? [], columns), sheet: said.sheet };
	}
	if ("head" in said) {
		return { ...anew, ...headingsAt(sheets[told.sheet]?.lines ?? [], columns, said.head), sheet: told.sheet };
	}
	if ("place" in said) {
		return { ...told, leavesOut: false, places: { ...told.places, [said.path]: said.place }, refused: {} };
	}
	return "refused" in said ? { ...told, leavesOut: false, refused: { ...told.refused, ...byLine(said.refused, from) } } : { ...told, ...said };
}

export const openSheet = Effect.fnUntraced(function* (wanted: Wanted, file: File) {
	const sheets = yield* readSheet(file);
	const before = yield* picksBefore(wanted.columns, sheets);
	const found = before ?? findSheet(sheets, wanted.columns);
	return opens(wanted, { file: file.name, sheets }, { answers: {}, ...found, isKnown: before !== undefined, leavesOut: false, refused: {} });
});

export function keepsPicks({ columns }: Wanted, { sheets, told }: Opened) {
	return keepPicks(columns, sheets, told);
}

// Whoever left lines out knew of these, and not of others that are wrong since then.
export function openAgain(wanted: Wanted, opened: Opened, said: Said): Opened {
	const told = toldBy(wanted, opened, said);
	const next = opens(wanted, opened, told);
	const isNews = told.leavesOut && opened.told.leavesOut && !Equal.equals(next.broken, opened.broken);
	return isNews ? opens(wanted, opened, { ...told, leavesOut: false }) : next;
}
