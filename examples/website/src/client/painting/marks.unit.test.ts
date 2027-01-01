import { expect, it } from "vitest";
import { marksOf } from "#client/painting/marks.ts";
import { note } from "#client/test-support/note.ts";

const LINE = note({
	strokes: [
		[
			[0, 0],
			[100, 0],
		],
		[
			[150, 0],
			[200, 0],
		],
	],
});

function goneOf(line: typeof LINE & { readonly swept?: number }) {
	const [mark] = marksOf({ isFresh: () => false, notes: [line], openedAt: 0, replays: false, wiped: [] });
	return [mark?.how, mark?.gone];
}

it("takes a line away up to the piece that the janitor has reached", () => {
	expect(goneOf(LINE)).toStrictEqual(["now", 0]);
	expect(goneOf({ ...LINE, swept: 1 })).toStrictEqual(["goes", 150]);
	expect(goneOf({ ...LINE, stage: "swept", swept: 2 })).toStrictEqual(["goes", 200]);
});
