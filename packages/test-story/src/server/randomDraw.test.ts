import { Effect, Random } from "effect";
import { expect, it } from "vitest";
import { randomDraw } from "#server/randomDraw.ts";

const integers = Effect.all([Random.nextInt, Random.nextInt, Random.nextInt]);

it("pins every double draw", () => {
	expect(Effect.runSync(Effect.all([Random.next, Random.next]).pipe(Effect.provide(randomDraw(0.25))))).toStrictEqual([0.25, 0.25]);
});

it("draws Random.nextInt from the seeded Random it replaces", () => {
	const seeded = Effect.runSync(Random.withSeed(integers, 7));
	expect(Effect.runSync(Random.withSeed(integers.pipe(Effect.provide(randomDraw(0.25))), 7))).toStrictEqual(seeded);
});
