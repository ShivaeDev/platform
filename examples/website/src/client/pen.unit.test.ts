import { DateTime } from "effect";
import { expect, it } from "vitest";
import type { Touch } from "#client/chalkPointer.ts";
import { answered, nextPiece, type Pen, RESTS, touched } from "#client/pen.ts";

const CHALK = { colour: "blue", part: "hero" } as const;

function after(pen: typeof Pen.Type, ...touches: readonly (readonly [Touch["phase"], number, number])[]) {
	return touches.reduce((now, [phase, x, y]) => touched(now, CHALK, { at: DateTime.makeUnsafe(0), phase, x, y, yInPart: y * 2 }), pen);
}

function sent(pen: typeof Pen.Type) {
	const next = nextPiece(pen);
	return { pen: next === undefined ? pen : { ...pen, sending: next.sending }, piece: next?.piece };
}

it("takes a tap for a place to write", () => {
	const pen = after(RESTS, ["down", 100, 50], ["up", 100, 50]);

	expect(pen).toMatchObject({ lines: [], spot: { ...CHALK, x: 100, y: 100 } });
});

it("sends only the new points of a line while the chalk moves, and says when it is lifted", () => {
	const first = sent(after(RESTS, ["down", -100, 50], ["move", -110, 60], ["move", -90, 70]));
	expect(first.piece).toStrictEqual({
		...CHALK,
		beganAt: DateTime.makeUnsafe(0),
		done: false,
		id: null,
		piece: [
			[0, 0],
			[-10, 10],
			[10, 20],
		],
		x: -100,
		y: 100,
	});
	const waiting = after(first.pen, ["move", -80, 70]);
	expect(nextPiece(waiting)).toBeUndefined();

	const more = sent(after(answered(waiting, 7, []), ["move", -70, 70], ["up", -70, 70]));

	expect(more.piece).toMatchObject({
		done: true,
		id: 7,
		piece: [
			[20, 20],
			[30, 20],
		],
	});
	expect(nextPiece(answered(more.pen, 7, []))).toBeUndefined();
});

it("leaves nothing behind when a finger turns out to scroll the page", () => {
	expect(after(RESTS, ["down", 100, 50], ["move", 100, 70], ["lost", 100, 90])).toMatchObject({ lines: [], spot: null });
});

it("keeps the piece of a line that goes on to the next sheet, and opens no slate for a short one", () => {
	const long = after(RESTS, ["down", 900, 50], ["move", 950, 50], ["move", 1010, 50], ["leaves", 1010, 50]);
	expect(sent(long).piece).toMatchObject({ done: true, x: 900 });

	expect(after(RESTS, ["down", 990, 50], ["leaves", 1010, 50])).toMatchObject({ lines: [], spot: null });
});
