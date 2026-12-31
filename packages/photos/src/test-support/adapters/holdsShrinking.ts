import { Effect, Latch } from "effect";

// A slow phone: a photo that is chosen from now on is made small only once the Effect that this gives has run.
export function holdsShrinking() {
	const gate = Latch.makeUnsafe();
	const { createImageBitmap } = globalThis;
	return Effect.as(
		Effect.acquireRelease(
			Effect.sync(() =>
				Object.assign(globalThis, {
					createImageBitmap: async (file: Blob) => {
						await Effect.runPromise(gate.await);
						return createImageBitmap(file);
					},
				}),
			),
			// One that a story leaves waiting would hold up the photos of the next.
			() =>
				Effect.andThen(
					gate.open,
					Effect.sync(() => Object.assign(globalThis, { createImageBitmap })),
				),
		),
		gate.open,
	);
}
