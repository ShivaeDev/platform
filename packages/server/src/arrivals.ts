import type { Readable } from "node:stream";
import { Effect, Queue, Stream } from "effect";

export function arrivals(line: Readable) {
	return Stream.callback<number>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				function arrived(chunk: Uint8Array) {
					Queue.offerUnsafe(queue, chunk.length);
				}
				line.on("data", arrived);
				return arrived;
			}),
			(arrived) => Effect.sync(() => line.off("data", arrived)),
		),
	);
}
