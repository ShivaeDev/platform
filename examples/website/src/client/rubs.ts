import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";

const ENOUGH_PIXELS = 160;

// A wiper that moves over chalk with the button down takes some of it away each time, and reports once all of it is gone.
export const rubs = Mount.makeStream("Rubs", {}, (node: HTMLElement) =>
	Stream.callback<void>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const ended = new AbortController();
				let rubbed = 0;
				node.addEventListener(
					"pointermove",
					({ buttons, movementX, movementY }) => {
						if (buttons === 0 || rubbed >= ENOUGH_PIXELS) {
							return;
						}
						rubbed += Math.hypot(movementX, movementY);
						node.style.opacity = `${Math.max(0, 1 - rubbed / ENOUGH_PIXELS)}`;
						if (rubbed >= ENOUGH_PIXELS) {
							Queue.offerUnsafe(queue, undefined);
						}
					},
					{ signal: ended.signal },
				);
				return ended;
			}),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
