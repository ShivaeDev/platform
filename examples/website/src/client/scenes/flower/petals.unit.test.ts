import { Schema } from "effect";
import { expect, it } from "vitest";
import { begun, finished, isClosed, longer, onFlower, petalTowards } from "#client/scenes/flower/petals.ts";
import { MOST_PETAL_POINTS, MOST_PETALS, Petals } from "#modules/chalk/Flower.ts";

const isSavable = Schema.is(Petals);

it("a tap becomes a whole petal towards the place that was tapped", () => {
	const [petal] = finished(begun([], "pink", [700, 0]));
	expect(isClosed(petal?.points ?? [])).toBe(true);
	expect(petalTowards([700, 0]).every(([x]) => x > 0)).toBe(true);
});

it("a line stays as it was drawn, and only one that comes back to its start is filled", () => {
	const line = longer(begun([], "blue", [0, 0]), [0, -900]);
	expect(finished(line)).toBe(line);
	expect(isClosed(line[0]?.points ?? [])).toBe(false);
	expect(
		isClosed([
			[0, 0],
			[-300, -900],
			[300, -900],
			[40, -30],
		]),
	).toBe(true);
});

it("a long line follows the hand to its end", () => {
	const turns = Array.from({ length: 5 * MOST_PETAL_POINTS }, (_, index) => onFlower(900 * Math.cos(index / 20), 900 * Math.sin(index / 20)));
	const [line] = turns.reduce(longer, begun([], "blue", [900, 0]));
	expect(line?.points.at(-1)).toStrictEqual(turns.at(-1));
	expect(line?.points[0]).toStrictEqual([900, 0]);
});

it("whatever somebody draws can be saved", () => {
	const wild = Array.from({ length: 2 * MOST_PETAL_POINTS }, (_, index) => onFlower((index % 2) * 9000, index * 40));
	const petals = Array.from({ length: MOST_PETALS + 5 }).reduce<ReturnType<typeof begun>>(
		(before) => finished(wild.reduce(longer, begun(before, "red", [0, 0]))),
		[],
	);
	expect(petals).toHaveLength(MOST_PETALS);
	expect(isSavable(petals)).toBe(true);
});
