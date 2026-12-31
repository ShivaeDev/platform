import { DateTime } from "effect";
import { expect, it } from "vitest";
import { ownLines, wallNow } from "#client/wallNow.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const LINE: typeof Chalk.Type = {
	by: { colour: "pink", hat: "none", id: 1, name: "Pip" },
	checkedAt: null,
	colour: "blue",
	createdAt: DateTime.makeUnsafe(0),
	endedAt: null,
	gone: [],
	id: 5,
	liveAt: null,
	part: "forms",
	stage: "drawing",
	strokes: null,
	text: null,
	wipedAt: null,
	wiper: null,
	x: 100,
	y: 500,
};

it("keeps the line that this window draws under the chalk, and shows the saved one only once it is finished", () => {
	const strokes = [
		[
			[0, 0],
			[10, 0],
		],
	] as const;
	const growing = { answeredAt: 1, lines: [{ noteId: 5, strokes, updatedAt: DateTime.makeUnsafe(0) }], statements: 0 };
	const drawn = wallNow({ growing, shown: { answeredAt: 1, notes: [LINE], statements: 0 } }, []);
	const finished = drawn.map((note) => ({ ...note, stage: "live" as const }));

	expect(ownLines(drawn, [5])).toStrictEqual({ arrived: [], others: [] });
	expect(ownLines(drawn, [])).toStrictEqual({ arrived: [], others: drawn });
	expect(ownLines(finished, [5])).toStrictEqual({ arrived: [5], others: finished });
});
