import { expect, it } from "vitest";
import { note } from "#client/test-support/note.ts";
import { crawlersOf } from "#client/tunnel/crawlersOf.ts";
import { queued } from "#client/tunnel/queued.ts";

const PIECE = [
	[0, 0],
	[40, 0],
] as const;
const LINE = note({ strokes: [PIECE, PIECE, PIECE] });
const BEGAN = LINE.createdAt.epochMilliseconds;

function after(seconds: number) {
	return queued(crawlersOf([LINE], []), { clock: BEGAN + seconds * 1000, length: 1000 });
}

it("makes one piece of each half second, and leaves out what the janitor has taken", () => {
	expect(crawlersOf([LINE], []).map(({ born }) => born - BEGAN)).toStrictEqual([1000, 500, 0]);
	expect(crawlersOf([{ ...LINE, swept: 2 }], []).map(({ key }) => key)).toStrictEqual(["5-2"]);
	expect(crawlersOf([{ ...LINE, stage: "swept" }], [])).toStrictEqual([]);
});

it("keeps the pieces apart in the quiet minutes, and brings each to the end when its time is up", () => {
	const [last = 0, middle = 0, first = 0] = after(400);
	expect([first - middle, middle - last]).toStrictEqual([5.5, 5.5]);
	expect(after(0)).toStrictEqual([0, 0, 0]);
	expect(after(900)[2]).toBe(1000);
});
