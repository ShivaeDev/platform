import { expect, it } from "vitest";
import { note } from "#client/test-support/note.ts";
import { crawlerDistances } from "#client/tunnel/crawlerDistances.ts";
import { crawlersFromNotes } from "#client/tunnel/crawlersFromNotes.ts";

// A crawler is half a second of a drawn line ("a piece") on its way through the pictured tunnel to the janitor, the background job that removes each
// piece 15 minutes after it was drawn. A line is stored as a note; this one took a second and a half to draw, so it has three pieces.
const PIECE = [
	[0, 0],
	[40, 0],
] as const;
const LINE = note({ id: 7, pieces: [PIECE, PIECE, PIECE] });
const LINE_BEGAN_AT_MS = LINE.createdAt.epochMilliseconds;
const TUNNEL_LENGTH_PX = 1000;

function distancesAfter(seconds: number) {
	return crawlerDistances(crawlersFromNotes([LINE], []), { timeMs: LINE_BEGAN_AT_MS + seconds * 1000, tunnelLength: TUNNEL_LENGTH_PX });
}

it("makes a crawler of each half second of a line, the newest first, and leaves out what the janitor has taken", () => {
	expect(crawlersFromNotes([LINE], []).map(({ drawnAtMs }) => drawnAtMs - LINE_BEGAN_AT_MS)).toStrictEqual([1000, 500, 0]);
	expect(crawlersFromNotes([{ ...LINE, sweptPieces: 2 }], []).map(({ key }) => key)).toStrictEqual(["7-2"]);
	expect(crawlersFromNotes([{ ...LINE, stage: "swept" }], [])).toStrictEqual([]);
});

it("starts crawlers at 0, keeps a gap between them while they hardly move, and brings each to the end after 15 minutes", () => {
	// By age alone, the three would lie almost on top of each other after 400 seconds.
	const [newest = 0, middle = 0, oldest = 0] = distancesAfter(400);
	expect([oldest - middle, middle - newest]).toStrictEqual([5.5, 5.5]);
	expect(distancesAfter(0)).toStrictEqual([0, 0, 0]);
	expect(distancesAfter(15 * 60).at(-1)).toBe(TUNNEL_LENGTH_PX);
});
