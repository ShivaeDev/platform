import { neverMeet } from "#neverMeet.ts";
import type { Kind, ReadMark, Span } from "#readMarks.ts";

// One mark of a row in words. What is shown and what is read aloud both come from here, so they cannot disagree.
interface Reading {
	readonly mark: ReadMark;
	readonly words: string;
}

interface Tongue {
	readonly to: string;
	readonly words: (value: number) => string;
}

export function sizeOf(kind: Kind, { from, to }: Span) {
	return kind === "bar" ? to - from : to;
}

export function readingsOf(row: number, marks: readonly ReadMark[], { to, words }: Tongue): readonly Reading[] {
	// What was measured comes before what is usual, which is much the same in every row.
	const ordered = [...marks.filter(({ kind }) => kind !== "band"), ...marks.filter(({ kind }) => kind === "band")];
	return ordered.flatMap((mark) => {
		const span = mark.spans[row];
		const others = marks.filter((other) => other !== mark && other.spans[row] !== undefined);
		if (span === undefined) {
			return others.length === 0 || others.some((other) => neverMeet(mark, other)) ? [] : [{ mark, words: "no value" }];
		}
		if (mark.kind === "band") {
			return [{ mark, words: `${words(span.from)}${to}${words(span.to)}` }];
		}
		const alone = span.begins === true && span.from !== 0 && !others.some((other) => other.spans[row]?.to === span.from);
		const begins = alone ? ` from ${words(span.from)}` : "";
		return [{ mark, words: `${words(sizeOf(mark.kind, span))}${begins}${mark.unfinished.has(row) ? " so far" : ""}` }];
	});
}
