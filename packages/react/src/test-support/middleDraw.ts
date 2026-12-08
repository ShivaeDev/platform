import { Layer, Random } from "effect";

// Pinning Effect's random draw at the middle of its range makes a jittered retry wait exactly its base delay.
export const middleDraw = Layer.succeed(Random.Random, Random.Random.of({ nextDoubleUnsafe: () => 0.5, nextIntUnsafe: () => 0 }));
