import { DateTime } from "effect";
import { expect, it } from "vitest";
import { pathsOf } from "#client/pathsOf.ts";
import { rubbedBy, together } from "#client/rubbedBy.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const NOTE: typeof Chalk.Type = {
	by: { colour: "pink", hat: "none", id: 1, name: "Pip" },
	checkedAt: null,
	colour: "blue",
	createdAt: DateTime.makeUnsafe(0),
	endedAt: null,
	gone: [],
	id: 5,
	liveAt: null,
	part: "forms",
	stage: "live",
	strokes: [
		[
			[0, 0],
			[50, 0],
		],
		[
			[100, 0],
			[150, 0],
			[200, 0],
		],
	],
	text: null,
	wipedAt: null,
	wiper: null,
	x: 100,
	y: 500,
};

it("wipes the points under the wiper, however tall the part of the page is", () => {
	const part = { part: "forms", radius: 20, spots: [[200, 410]], tall: 800 } as const;

	expect(rubbedBy([NOTE], { letters: [], parts: [part] })).toStrictEqual([{ gone: [2], id: 5 }]);
	expect(rubbedBy([NOTE], { letters: [], parts: [{ ...part, part: "live" }] })).toStrictEqual([]);
});

it("keeps what was wiped before", () => {
	expect(together([{ gone: [1, 2], id: 5 }], [{ gone: [2, 3], id: 5 }])).toStrictEqual([{ gone: [1, 2, 3], id: 5 }]);
});

it("draws a line on from piece to piece, and leaves a gap where the wiper was", () => {
	expect(pathsOf(NOTE.strokes ?? [], [])).toStrictEqual(["M0 0Q0 0 25 0", "M25 0Q50 0 75 0Q100 0 125 0Q150 0 175 0L200 0"]);
	expect(pathsOf(NOTE.strokes ?? [], [2])).toStrictEqual(["M0 0Q0 0 25 0L50 0", "M150 0Q150 0 175 0L200 0"]);
});
