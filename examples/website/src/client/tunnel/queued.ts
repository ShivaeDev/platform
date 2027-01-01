import { along } from "#client/tunnel/along.ts";
import type { Crawler } from "#client/tunnel/crawlersOf.ts";

const GAP = 5.5;

interface Queue {
	readonly clock: number;
	readonly length: number;
}

// How far each piece is, the youngest first as they come in. Nobody walks over who is ahead in the same lane, so the pieces never lie in a heap.
export function queued(crawlers: readonly Crawler[], { clock, length }: Queue): readonly number[] {
	const ahead = new Map<number, number>();
	const gap = Math.min(GAP, (length * 0.8) / (crawlers.length || 1));
	return crawlers
		.toReversed()
		.map(({ born, lane }) => {
			const way = Math.min(along((clock - born) / 1000) * length, (ahead.get(lane) ?? length + gap) - gap);
			ahead.set(lane, way);
			return Math.max(0, way);
		})
		.toReversed();
}
