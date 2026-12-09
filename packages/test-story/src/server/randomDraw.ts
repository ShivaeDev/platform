import { Layer, Random } from "effect";

// Jitter reads only the double draw; integer draws answer zero so a story that pins the draw has no other random input.
export function randomDraw(draw: number) {
	return Layer.succeed(Random.Random, Random.Random.of({ nextDoubleUnsafe: () => draw, nextIntUnsafe: () => 0 }));
}
