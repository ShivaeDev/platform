import { DateTime } from "effect";
import { expect, it } from "vitest";
import { leaving } from "#client/belt/leaving.ts";
import { note } from "#client/test-support/note.ts";

const QUARTER = 900_000;

it("lets each note walk in its own last ten seconds, while the one drawn right after it still stands", () => {
	const first = note({ createdAt: DateTime.makeUnsafe(0), id: 1 });
	const second = note({ createdAt: DateTime.makeUnsafe(700), id: 2 });
	const { nextInSeconds, stays, walks } = leaving([first, second], QUARTER - 10_000);

	expect({ nextInSeconds, stays, walks }).toStrictEqual({ nextInSeconds: 10, stays: [second], walks: [{ note: first, way: 0 }] });
	expect(leaving([first, second], QUARTER - 5000).walks.map(({ way }) => way.toFixed(2))).toStrictEqual(["0.50", "0.43"]);
});

it("counts for words from when they were on the page, and keeps a late one at the end of the way", () => {
	const words = note({ createdAt: DateTime.makeUnsafe(0), liveAt: DateTime.makeUnsafe(5000), strokes: null, text: "Hello" });

	expect(leaving([words], QUARTER - 5000).nextInSeconds).toBe(10);
	expect(leaving([words], QUARTER + 9000)).toMatchObject({ nextInSeconds: 0, walks: [{ way: 1 }] });
	expect(leaving([], 0).nextInSeconds).toBeUndefined();
});
