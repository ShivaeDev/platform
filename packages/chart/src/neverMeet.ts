import type { ReadMark } from "#readMarks.ts";

// Marks that never have a value in the same row split the rows between them, such as runs told apart by their branch.
export function neverMeet({ spans }: ReadMark, other: ReadMark) {
	return spans.every((span, row) => span === undefined || other.spans[row] === undefined);
}
