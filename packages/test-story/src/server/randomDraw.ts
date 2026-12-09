import { Effect, Layer, Random } from "effect";

// Jitter reads only the double draw, so Random.nextInt keeps the surrounding source.
export function randomDraw(draw: number) {
	return Layer.effect(
		Random.Random,
		Effect.map(Random.Random, (source) => Random.Random.of({ nextDoubleUnsafe: () => draw, nextIntUnsafe: () => source.nextIntUnsafe() })),
	);
}
