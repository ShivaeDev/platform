import { Effect } from "effect";

const FRAMES = 8;

// Opening, closing and giving the focus back each wait for a painted frame.
export const painted = Effect.promise(async () => {
	for (let frame = 0; frame < FRAMES; frame += 1) {
		await new Promise(requestAnimationFrame);
	}
});
