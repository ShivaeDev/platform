import { Effect, Random } from "effect";
import { expect, it } from "vitest";
import { randomDraw } from "#server/randomDraw.ts";

it("pins every double draw and leaves integer draws to the source it replaces", () => {
	const draws = Effect.all([Random.next, Random.next, Random.nextInt, Random.nextInt]).pipe(Effect.provide(randomDraw(0.25)), Effect.runSync);
	expect(draws.slice(0, 2)).toStrictEqual([0.25, 0.25]);
	expect(draws[2]).not.toBe(draws[3]);
});
