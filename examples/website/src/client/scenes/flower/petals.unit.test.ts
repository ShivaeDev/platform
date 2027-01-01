import { Schema } from "effect";
import { expect, it } from "vitest";
import { extendLastPetal, isClosed, petalTowards, startPetal, toFlowerPoint, turnTapIntoPetal } from "#client/scenes/flower/petals.ts";
import { MAX_PETALS, MAX_POINTS_PER_PETAL, Petals } from "#modules/chalk/Flower.ts";

// Points are in thousandths of the radius of the ring that the flower is drawn in, counted from its centre.
const canBeSaved = Schema.is(Petals);

it("turns a tap into a whole petal that points to where the visitor tapped", () => {
	const [petal] = turnTapIntoPetal(startPetal([], "pink", [700, 0]));
	expect(isClosed(petal?.points ?? [])).toBe(true);
	expect(petalTowards([700, 0]).every(([x]) => x > 0)).toBe(true);
});

it("keeps a line as it was drawn, and counts it as closed only when it comes back to its start", () => {
	const line = extendLastPetal(startPetal([], "blue", [0, 0]), [0, -900]);
	expect(turnTapIntoPetal(line)).toBe(line);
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

it("keeps the start and the end of a line with more points than can be saved", () => {
	const circlingPoints = Array.from({ length: 5 * MAX_POINTS_PER_PETAL }, (_, index) =>
		toFlowerPoint(900 * Math.cos(index / 20), 900 * Math.sin(index / 20)),
	);
	const [line] = circlingPoints.reduce(extendLastPetal, startPetal([], "blue", [900, 0]));
	expect(line?.points.at(-1)).toStrictEqual(circlingPoints.at(-1));
	expect(line?.points[0]).toStrictEqual([900, 0]);
});

it("can save whatever a visitor draws, also far outside the ring and with too many petals", () => {
	const scribble = Array.from({ length: 2 * MAX_POINTS_PER_PETAL }, (_, index) => toFlowerPoint((index % 2) * 9000, index * 40));
	const petals = Array.from({ length: MAX_PETALS + 5 }).reduce<ReturnType<typeof startPetal>>(
		(earlierPetals) => turnTapIntoPetal(scribble.reduce(extendLastPetal, startPetal(earlierPetals, "red", [0, 0]))),
		[],
	);
	expect(petals).toHaveLength(MAX_PETALS);
	expect(canBeSaved(petals)).toBe(true);
});
