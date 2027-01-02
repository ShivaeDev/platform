import { MutableHashSet, Result } from "effect";
import type { Unique } from "#ui/schema/checks.ts";
import type { RowsPlan } from "#ui/schema/Plan.ts";

// What makes a row another one than the rest, or nothing while that is not written yet. The schema asks it of whole rows, and one that somebody is
// still writing may lack what it reads.
export function markOf({ by }: Unique, row: unknown): unknown {
	const mark = row === undefined ? undefined : Result.getOrUndefined(Result.try(() => by(row)));
	return mark === null ? undefined : mark;
}

// The places of the rows that say again what one above them says, and the words for it.
export function takenTwice({ unique }: RowsPlan, rows: readonly unknown[]): readonly (readonly [at: number, words: string])[] {
	return unique.flatMap((each) => {
		const seen = MutableHashSet.empty<unknown>();
		return rows.flatMap((row, at) => {
			const mark = markOf(each, row);
			if (mark !== undefined && MutableHashSet.has(seen, mark)) {
				return [[at, each.words] as const];
			}
			MutableHashSet.add(seen, mark);
			return [];
		});
	});
}
