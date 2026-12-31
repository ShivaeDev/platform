import { DateTime } from "effect";
import { expect, it } from "vitest";
import { cratesOf } from "#client/cratesOf.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

function note(id: number, who: number, some: Partial<Note> = {}): Note {
	return {
		by: { colour: "pink", hat: "none", id: who, name: "Pip" },
		checkedAt: null,
		colour: "blue",
		createdAt: DateTime.makeUnsafe(id),
		endedAt: null,
		id,
		liveAt: null,
		part: "forms",
		stage: "live",
		strokes: [[[0, 0]]],
		text: null,
		x: 0,
		y: 0,
		...some,
	};
}

it("puts the drawings of one person into one crate, and gives each crate on the page a slot of its own", () => {
	const text = note(3, 1, { strokes: null, text: "Hello" });
	const crates = cratesOf([note(5, 1), note(4, 2), text, note(2, 1)]);

	expect(crates.map(({ count, key, slot }) => ({ count, key, slot }))).toStrictEqual([
		{ count: 2, key: "drawn-1", slot: 0 },
		{ count: 1, key: "drawn-2", slot: 1 },
		{ count: 1, key: "3", slot: 2 },
	]);
});

it("keeps the crate at the drawing station while its person draws, and counts only what is still there", () => {
	const [crate] = cratesOf([note(3, 1, { stage: "drawing", strokes: null }), note(2, 1), note(1, 1, { stage: "wiped" })]);

	expect(crate).toMatchObject({ count: 2, stage: "drawing" });
});
