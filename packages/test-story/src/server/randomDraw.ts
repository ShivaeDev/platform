import { Effect, Layer, Random } from "effect";

// Jitter reads only the double draw, so integer draws stay with the surrounding source: a pinned story still draws unique tokens and ids.
export function randomDraw(draw: number) {
	return Layer.effect(
		Random.Random,
		Effect.map(Random.Random, (source) => Random.Random.of({ nextDoubleUnsafe: () => draw, nextIntUnsafe: () => source.nextIntUnsafe() })),
	);
}
