import { isOwnNote, type LiveNote } from "#client/BoardData.ts";
import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";

// One piece of chalk on its way through the tunnel to the janitor, who removes it 15 minutes after it was drawn. A drawn line is saved in pieces of
// half a second, and each is a crawler; a text is a single one. It falls into the tunnel from `x` and `y`, in thousandths of its sheet's width.
export interface Crawler {
	readonly colour: LiveNote["colour"];
	readonly drawnAtMs: number;
	readonly isOwn: boolean;
	readonly key: string;
	readonly lane: number;
	readonly noteId: number;
	readonly sheet: LiveNote["sheet"];
	readonly x: number;
	readonly y: number;
}

const LANE_COUNT = 3;

// The lanes are -1, 0 and 1, side by side. Everything from one visitor stays in the same lane.
function laneOf({ creature }: LiveNote) {
	return (creature.id % LANE_COUNT) - 1;
}

function crawlersFromNote(note: LiveNote, isOwn: boolean): readonly Crawler[] {
	const { colour, createdAt, id, liveAt, pieces, sheet, sweptPieces = 0 } = note;
	const start = placeOnSheet(note);
	const shared = { colour, isOwn, lane: laneOf(note), noteId: id, sheet };
	if (pieces === null) {
		return liveAt === null ? [] : [{ ...shared, drawnAtMs: liveAt.epochMilliseconds, key: `${id}`, x: start.x, y: start.y }];
	}
	if (pieces.flat().length === 0) {
		return [];
	}
	return pieces.slice(sweptPieces).map((points, index) => {
		const pieceIndex = sweptPieces + index;
		const [middleX, middleY] = points[Math.floor(points.length / 2)] ?? [0, 0];
		return {
			...shared,
			drawnAtMs: createdAt.epochMilliseconds + pieceIndex * PIECE_DURATION_MS,
			key: `${id}-${pieceIndex}`,
			x: start.x + middleX,
			y: start.y + middleY,
		};
	});
}

export function crawlersFromNotes(notes: readonly LiveNote[], ownNoteKeys: readonly number[]): readonly Crawler[] {
	const isOwn = isOwnNote(ownNoteKeys);
	const crawlers = notes.filter(({ stage }) => stage === "drawing" || stage === "live").flatMap((note) => crawlersFromNote(note, isOwn(note)));
	return crawlers.toSorted((first, second) => second.drawnAtMs - first.drawnAtMs);
}
