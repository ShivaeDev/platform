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
const LINE_ID = 7;
const LINE = note({ id: LINE_ID, pieces: [PIECE, PIECE, PIECE] });
const NO_NOTES_BY_THIS_VISITOR: readonly number[] = [];
const LINE_BEGAN_AT_MS = LINE.createdAt.epochMilliseconds;
const TUNNEL_LENGTH_PX = 1000;
const LIFETIME_SECONDS = 15 * 60;

// Crawlers move fast only in their first and last 30 seconds. In the quiet minutes between, these three would lie almost on top of each other by
// their age alone, so the tunnel holds them apart by a fixed gap.
const AGE_IN_QUIET_PHASE_SECONDS = 400;
const QUEUE_GAP_PX = 5.5;

function distancesAfter(seconds: number) {
	return crawlerDistances(crawlersFromNotes([LINE], NO_NOTES_BY_THIS_VISITOR), {
		timeMs: LINE_BEGAN_AT_MS + seconds * 1000,
		tunnelLength: TUNNEL_LENGTH_PX,
	});
}

it("makes a crawler of each half second of a line, the newest first, and leaves out what the janitor has taken", () => {
	expect(crawlersFromNotes([LINE], NO_NOTES_BY_THIS_VISITOR).map(({ drawnAtMs }) => drawnAtMs - LINE_BEGAN_AT_MS)).toStrictEqual([1000, 500, 0]);
	expect(crawlersFromNotes([{ ...LINE, sweptPieces: 2 }], NO_NOTES_BY_THIS_VISITOR).map(({ key }) => key)).toStrictEqual([`${LINE_ID}-2`]);
	expect(crawlersFromNotes([{ ...LINE, stage: "swept" }], NO_NOTES_BY_THIS_VISITOR)).toStrictEqual([]);
});

it("starts crawlers at 0, keeps a gap between them while they hardly move, and brings each to the end after 15 minutes", () => {
	const [newest = 0, middle = 0, oldest = 0] = distancesAfter(AGE_IN_QUIET_PHASE_SECONDS);
	expect([oldest - middle, middle - newest]).toStrictEqual([QUEUE_GAP_PX, QUEUE_GAP_PX]);
	expect(distancesAfter(0)).toStrictEqual([0, 0, 0]);
	expect(distancesAfter(LIFETIME_SECONDS).at(-1)).toBe(TUNNEL_LENGTH_PX);
});
