import { DateTime } from "effect";
import { expect, it } from "vitest";
import type { Touch } from "#client/chalkPointer.ts";
import { answered, dried, nextSave } from "#client/nextSave.ts";
import { type Pen, RESTS, touched } from "#client/pen.ts";
import type { Drawn } from "#modules/chalk/shapes.ts";

const SPOT = { colour: "blue", part: "ask-words" } as const;
const CHALK: Pick<typeof Drawn.Type, "strength" | "tool"> = { strength: 2, tool: "chalk" };

function drawnWith(tool: typeof CHALK, pen: typeof Pen.Type, ...touches: readonly (readonly [Touch["phase"], number, number])[]) {
	return touches.reduce(
		(now, [phase, x, y]) => touched(now, { ...SPOT, ...tool, isDry: false }, { at: DateTime.makeUnsafe(0), phase, x, y, yInPart: y * 2 }),
		pen,
	);
}

function after(pen: typeof Pen.Type, ...touches: readonly (readonly [Touch["phase"], number, number])[]) {
	return drawnWith(CHALK, pen, ...touches);
}

function sent(pen: typeof Pen.Type) {
	const next = nextSave(pen);
	return { pen: next === undefined ? pen : { ...pen, sending: next.sending }, piece: next?.lines[0], pieces: next?.lines.length };
}

it("takes a tap for a place to write", () => {
	const pen = after(RESTS, ["down", 100, 50], ["up", 100, 50]);

	expect(pen).toMatchObject({ lines: [], spot: { ...SPOT, x: 100, y: 100 } });
});

it("takes a tap with the spray can for a cloud", () => {
	expect(drawnWith({ strength: 1, tool: "spray" }, RESTS, ["down", 100, 50], ["up", 100, 50])).toMatchObject({
		lines: [{ down: false, tool: "spray" }],
		spot: null,
	});
});

it("sends only the new points of a line while the chalk moves, and says when it is lifted", () => {
	const first = sent(after(RESTS, ["down", -100, 50], ["move", -110, 60], ["move", -90, 70]));
	expect(first.piece).toStrictEqual({
		...SPOT,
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
	expect(nextSave(waiting)).toBeUndefined();

	const more = sent(after(answered(waiting, [7], []), ["move", -70, 70], ["up", -70, 70]));

	expect(more.piece).toMatchObject({
		done: true,
		id: 7,
		piece: [
			[20, 20],
			[30, 20],
		],
	});
	expect(nextSave(answered(more.pen, [7], []))).toBeUndefined();
});

it("leaves nothing behind when a finger turns out to scroll the page", () => {
	expect(after(RESTS, ["down", 100, 50], ["move", 100, 70], ["lost", 100, 90])).toMatchObject({ lines: [], spot: null });
});

it("keeps the piece of a line that goes on to the next sheet, and opens no slate for a short one", () => {
	const long = after(RESTS, ["down", 900, 50], ["move", 950, 50], ["move", 1010, 50], ["leaves", 1010, 50]);
	expect(sent(long).piece).toMatchObject({ done: true, x: 900 });

	expect(after(RESTS, ["down", 990, 50], ["leaves", 1010, 50])).toMatchObject({ lines: [], spot: null });
});

it("takes a tap close to a line that was just drawn for a dot, and one far away for a place to write", () => {
	const line = after(RESTS, ["down", 100, 100], ["move", 100, 120], ["move", 100, 140], ["up", 100, 140]);

	expect(after(line, ["down", 102, 60], ["up", 102, 60])).toMatchObject({ lines: [{ x: 100 }, { down: false, x: 102 }], spot: null });
	expect(after(line, ["down", 500, 60], ["up", 500, 60])).toMatchObject({ lines: [{ x: 100 }], spot: { x: 500 } });
});

it("ends a line where it was saved once the bucket is empty, and keeps nothing for later", () => {
	const first = sent(after(RESTS, ["down", 0, 0], ["move", 10, 0], ["move", 20, 0]));
	const further = after(answered(first.pen, [7], []), ["move", 30, 0], ["up", 30, 0], ["down", 500, 0], ["move", 510, 0], ["move", 520, 0]);

	const { lines } = dried(further);

	expect(lines.map(({ id, points }) => [id, points.length])).toStrictEqual([[7, 3]]);
});

it("puts all lines that wait into one save", () => {
	const first = sent(after(RESTS, ["down", 0, 0], ["move", 10, 0], ["move", 20, 0], ["up", 20, 0]));
	const line = [
		["down", 500, 0],
		["move", 510, 0],
		["move", 520, 0],
		["up", 520, 0],
	] as const;
	const waiting = after(first.pen, ...line, ...line, ...line);

	const next = sent(answered(waiting, [7], []));

	expect(next.pieces).toBe(3);
	expect(answered(next.pen, [8, 9, 10], []).lines.map(({ finished, id }) => [finished, id])).toStrictEqual([7, 8, 9, 10].map((id) => [true, id]));
});
