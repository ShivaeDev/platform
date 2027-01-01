import { PIECE_MS } from "#client/drawing.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";
import { isOwn, type Kept } from "#client/wallNow.ts";

// One save of somebody on its way to the janitor: half a second of a line, or a few words.
export interface Crawler {
	readonly born: number;
	readonly colour: Kept["colour"];
	readonly isOwn: boolean;
	readonly key: string;
	readonly lane: number;
	readonly line: number;
	readonly part: Kept["part"];
	readonly x: number;
	readonly y: number;
}

const LANES = 3;

function piecesOf(note: Kept, isMine: boolean): readonly Crawler[] {
	const { colour, createdAt, id, liveAt, part, strokes, swept = 0 } = note;
	const shared = { colour, isOwn: isMine, lane: (note.by.id % LANES) - 1, line: id, part };
	if (strokes === null) {
		return liveAt === null ? [] : [{ ...shared, born: liveAt.epochMilliseconds, key: `${id}`, x: note.x, y: note.y }];
	}
	if (strokes.flat().length === 0) {
		return [];
	}
	const { x, y } = placeOnSheet(note);
	return strokes.slice(swept).map((piece, index) => {
		const [toX, toY] = piece[Math.floor(piece.length / 2)] ?? [0, 0];
		const at = swept + index;
		return { ...shared, born: createdAt.epochMilliseconds + at * PIECE_MS, key: `${id}-${at}`, x: x + toX, y: y + toY };
	});
}

// Everybody in the tunnel, the youngest first, so that the head of a line lies on top of what follows it.
export function crawlersOf(notes: readonly Kept[], made: readonly number[]): readonly Crawler[] {
	const isMine = isOwn(made);
	return notes
		.filter(({ stage }) => stage === "drawing" || stage === "live")
		.flatMap((note) => piecesOf(note, isMine(note)))
		.toSorted((one, other) => other.born - one.born);
}
