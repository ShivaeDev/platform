import { neverMeet } from "#neverMeet.ts";
import type { ReadMark, Span } from "#readMarks.ts";

export interface Reached extends Span {
	readonly row: number;
}

function rowsOfOthers(mark: ReadMark, marks: readonly ReadMark[]) {
	const others = marks.filter((other) => other !== mark && other.kind === mark.kind && neverMeet(mark, other));
	return new Set(mark.spans.flatMap((_, row) => (others.some(({ spans }) => spans[row] !== undefined) ? [row] : [])));
}

// The values that a line joins. A new run begins behind a row that nobody measured. A level holds until the next one.
// One that still grows is left out, because the way down to it would read as a drop.
export function lineRuns(mark: ReadMark, marks: readonly ReadMark[]): readonly (readonly Reached[])[] {
	const others = rowsOfOthers(mark, marks);
	const runs: Reached[][] = [];
	let open = false;
	for (const [row, span] of mark.spans.entries()) {
		if (span !== undefined && !mark.unfinished.has(row)) {
			if (!open) {
				runs.push([]);
			}
			runs.at(-1)?.push({ ...span, row });
			open = true;
		} else if (span === undefined && mark.look.step !== true && !others.has(row)) {
			open = false;
		}
	}
	return runs;
}
