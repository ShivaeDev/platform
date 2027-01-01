import { DateTime } from "effect";
import { expect, it } from "vitest";
import { note } from "#client/test-support/note.ts";
import { ownLines, wallNow } from "#client/wallNow.ts";

const LINE = note({ createdAt: DateTime.makeUnsafe(7000), liveAt: null, stage: "drawing", strokes: null });

it("keeps the line that this window draws under the chalk, and shows the saved one only once it is finished", () => {
	const strokes = [
		[
			[0, 0],
			[10, 0],
		],
	] as const;
	const lines = [{ noteId: 5, strokes, swept: 0, updatedAt: DateTime.makeUnsafe(0) }];
	const drawn = wallNow({ lines, notes: [LINE] });
	const finished = drawn.map((line) => ({ ...line, stage: "live" as const }));

	expect(ownLines(drawn, [5])).toStrictEqual({ arrived: [], others: [] });
	expect(ownLines(drawn, [7000])).toStrictEqual({ arrived: [], others: [] });
	expect(ownLines(drawn, [])).toStrictEqual({ arrived: [], others: drawn });
	expect(ownLines(finished, [5])).toStrictEqual({ arrived: [5], others: finished });
});
