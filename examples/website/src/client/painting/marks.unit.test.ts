import { expect, it } from "vitest";
import { marksFromNotes } from "#client/painting/marks.ts";
import { note } from "#client/test-support/note.ts";

// A note is saved chalk, here a drawn line, and a mark is the same line as the canvas paints it. A line is saved in pieces. The janitor, a background
// job, removes the oldest pieces first, and the canvas then animates how the line disappears from its start up to `sweptLength`. The stretch between
// two pieces (here from 100 to 150) is painted too and disappears with the piece before it.
const LINE_OF_TWO_PIECES = note({
	pieces: [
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

function sweepOfLine(sweptPieces: number) {
	const line = { ...LINE_OF_TWO_PIECES, sweptPieces };
	const [mark] = marksFromNotes({ isFresh: () => false, isReplay: false, notes: [line], openedAtMs: 0, wiperPaths: [] });
	return { animation: mark?.animation, sweptLength: mark?.sweptLength };
}

it("sweeps a line away up to the start of the first piece that the janitor has not removed", () => {
	expect(sweepOfLine(0)).toStrictEqual({ animation: "none", sweptLength: 0 });
	expect(sweepOfLine(1)).toStrictEqual({ animation: "sweep", sweptLength: 150 });
});

it("sweeps the whole line away once the janitor has removed all its pieces", () => {
	expect(sweepOfLine(2)).toStrictEqual({ animation: "sweep", sweptLength: 200 });
});
