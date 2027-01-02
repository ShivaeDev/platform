import type { Place } from "#amount.ts";
import type { ChartOptions } from "#ChartOptions.ts";
import { lineRuns } from "#lineRuns.ts";
import { type ReadMark, readMarks } from "#readMarks.ts";
import { identityOf } from "#rowIdentity.ts";
import { evenStops, placeRows, shareStops } from "#rowStops.ts";
import { sharePlace } from "#sharePlace.ts";
import { timeAloud, timeInWords } from "#timeInWords.ts";

type Asked<M, Row> = Pick<ChartOptions<M, Row, unknown, boolean, Place, boolean, string>, "at" | "picked" | "words" | "x">;

const PRECISE = { maximumFractionDigits: 2, roundingPriority: "morePrecision", signDisplay: "negative" } as const;
const grouped = new Intl.NumberFormat("en", { ...PRECISE, maximumSignificantDigits: 3 });
// An app often says no more than its unit, and nobody reads fifteen digits. Six are more than any chart shows.
const short = new Intl.NumberFormat("en", { ...PRECISE, maximumSignificantDigits: 6, useGrouping: false });

function plain(value: number) {
	return grouped.format(value);
}

function shortly(own: (value: number) => string) {
	return (value: number) => own(Number(short.format(value)));
}

function wordsOf(own: ((value: number) => string) | undefined, time: boolean) {
	if (own !== undefined) {
		return { spoken: shortly(own), words: shortly(own) };
	}
	// "3m" is heard as three meters.
	return time ? { spoken: timeAloud, words: timeInWords } : { spoken: plain, words: plain };
}

export function readChart<M, Row>(given: readonly Row[], { at, picked, words, x }: Asked<M, Row>, marksOf: (draw: never) => readonly unknown[]) {
	const placed = at === undefined ? undefined : placeRows(given, at);
	const rows = placed?.rows ?? given;
	const marks: readonly ReadMark[] = readMarks(marksOf, rows);
	const bars = marks.filter(({ kind }) => kind === "bar");
	const names = rows.map(x);
	const kept = picked === undefined ? -1 : rows.findIndex(picked);
	const time = marks.some((mark) => mark.time);
	return {
		...wordsOf(words, time),
		identities: rows.map((row, index) => identityOf(row, names[index] ?? "")),
		kept: kept < 0 ? null : kept,
		lines: marks.filter(({ kind }) => kind !== "bar").map((mark) => ({ mark, runs: lineRuns(mark, marks) })),
		marks,
		names,
		rows,
		shared: sharePlace(bars, rows),
		stops: placed?.stops ?? (bars.length > 0 ? shareStops(rows.length) : evenStops(rows.length)),
		time,
	};
}
