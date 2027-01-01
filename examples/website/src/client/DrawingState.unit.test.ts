import { DateTime } from "effect";
import { expect, it } from "vitest";
import { applyTouch, type DrawingState, NOTHING_DRAWN } from "#client/DrawingState.ts";
import { applyLinesSaved, dropPointsTheServerRefuses, takeUnsavedPieces } from "#client/takeUnsavedPieces.ts";
import type { ChalkTouch } from "#client/trackChalkPointer.ts";
import type { LineUpdate } from "#modules/chalk/shapes.ts";

type Touches = readonly (readonly [phase: ChalkTouch["phase"], x: number, y: number])[];

const COLOUR_AND_SHEET = { colour: "blue", sheet: "ask-words" } as const;
const CHALK: Pick<typeof LineUpdate.Type, "strength" | "tool"> = { strength: 2, tool: "chalk" };

// Draws on a sheet, one region of the page, that is half as high as it is wide. The touches give x and y in thousandths of its width, so y is twice
// as much in thousandths of its height.
function drawWith(brush: typeof CHALK, startState: typeof DrawingState.Type, ...touches: Touches) {
	return touches.reduce(
		(drawing, [phase, x, y]) =>
			applyTouch(
				drawing,
				{ ...COLOUR_AND_SHEET, ...brush, isRateLimitUsedUp: false },
				{ at: DateTime.makeUnsafe(0), phase, x, yInHeightUnits: y * 2, yInWidthUnits: y },
			),
		startState,
	);
}

function draw(drawing: typeof DrawingState.Type, ...touches: Touches) {
	return drawWith(CHALK, drawing, ...touches);
}

function startSave(drawing: typeof DrawingState.Type) {
	const save = takeUnsavedPieces(drawing);
	return { drawing: save?.drawing ?? drawing, lines: save?.lines ?? [] };
}

it("opens the note editor where somebody taps", () => {
	const drawing = draw(NOTHING_DRAWN, ["down", 100, 50], ["up", 100, 50]);

	expect(drawing).toMatchObject({ lines: [], noteEditorPlacement: { ...COLOUR_AND_SHEET, x: 100, y: 100 } });
});

it("sprays a cloud where somebody taps with the spray can", () => {
	expect(drawWith({ strength: 1, tool: "spray" }, NOTHING_DRAWN, ["down", 100, 50], ["up", 100, 50])).toMatchObject({
		lines: [{ isBeingDrawn: false, tool: "spray" }],
		noteEditorPlacement: null,
	});
});

it("sends only the new points of a line while the chalk moves, and says when the line is done", () => {
	const firstSave = startSave(draw(NOTHING_DRAWN, ["down", -100, 50], ["move", -110, 60], ["move", -90, 70]));
	expect(firstSave.lines[0]).toStrictEqual({
		...COLOUR_AND_SHEET,
		...CHALK,
		beganAt: DateTime.makeUnsafe(0),
		done: false,
		noteId: null,
		piece: [
			[0, 0],
			[-10, 10],
			[10, 20],
		],
		x: -100,
		y: 100,
	});
	const waiting = draw(firstSave.drawing, ["move", -80, 70]);
	expect(takeUnsavedPieces(waiting)).toBeUndefined();

	const secondSave = startSave(draw(applyLinesSaved(waiting, [7], []), ["move", -70, 70], ["up", -70, 70]));

	expect(secondSave.lines[0]).toMatchObject({
		done: true,
		noteId: 7,
		piece: [
			[20, 20],
			[30, 20],
		],
	});
	expect(takeUnsavedPieces(applyLinesSaved(secondSave.drawing, [7], []))).toBeUndefined();
});

it("leaves nothing behind when a finger turns out to scroll the page", () => {
	expect(draw(NOTHING_DRAWN, ["down", 100, 50], ["move", 100, 70], ["cancelled", 100, 90])).toMatchObject({
		lines: [],
		noteEditorPlacement: null,
	});
});

it("keeps the part of a line drawn before it leaves the sheet, and opens no note editor when that part is too short", () => {
	const long = draw(NOTHING_DRAWN, ["down", 900, 50], ["move", 950, 50], ["move", 1010, 50], ["leftSheet", 1010, 50]);
	expect(startSave(long).lines[0]).toMatchObject({ done: true, x: 900 });

	expect(draw(NOTHING_DRAWN, ["down", 990, 50], ["leftSheet", 1010, 50])).toMatchObject({ lines: [], noteEditorPlacement: null });
});

it("draws a dot for a tap close to the line just drawn, and opens the note editor for a tap far from it", () => {
	const line = draw(NOTHING_DRAWN, ["down", 100, 100], ["move", 100, 120], ["move", 100, 140], ["up", 100, 140]);

	expect(draw(line, ["down", 102, 60], ["up", 102, 60])).toMatchObject({
		lines: [{ x: 100 }, { isBeingDrawn: false, x: 102 }],
		noteEditorPlacement: null,
	});
	expect(draw(line, ["down", 500, 60], ["up", 500, 60])).toMatchObject({ lines: [{ x: 100 }], noteEditorPlacement: { x: 500 } });
});

it("ends a line at the last piece that was sent when the visitor's rate limit is used up, and drops the lines never sent", () => {
	const firstSave = startSave(draw(NOTHING_DRAWN, ["down", 0, 0], ["move", 10, 0], ["move", 20, 0]));
	const unsaved = draw(
		applyLinesSaved(firstSave.drawing, [7], []),
		["move", 30, 0],
		["up", 30, 0],
		["down", 500, 0],
		["move", 510, 0],
		["move", 520, 0],
	);

	const { lines } = dropPointsTheServerRefuses(unsaved);

	expect(lines.map(({ noteId, points }) => [noteId, points.length])).toStrictEqual([[7, 3]]);
});

it("puts all lines that wait into one save", () => {
	const firstSave = startSave(draw(NOTHING_DRAWN, ["down", 0, 0], ["move", 10, 0], ["move", 20, 0], ["up", 20, 0]));
	const line = [
		["down", 500, 0],
		["move", 510, 0],
		["move", 520, 0],
		["up", 520, 0],
	] as const;
	const waiting = draw(firstSave.drawing, ...line, ...line, ...line);

	const save = startSave(applyLinesSaved(waiting, [7], []));

	expect(save.lines).toHaveLength(3);
	expect(applyLinesSaved(save.drawing, [8, 9, 10], []).lines.map(({ isLastPieceSaved, noteId }) => [isLastPieceSaved, noteId])).toStrictEqual(
		[7, 8, 9, 10].map((id) => [true, id]),
	);
});
