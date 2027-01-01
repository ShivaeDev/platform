import type { Crawler } from "#client/tunnel/crawlersFromNotes.ts";
import { tunnelProgress } from "#client/tunnel/progress.ts";

const MAX_GAP_PX = 5.5;
const MAX_QUEUE_FRACTION = 0.8;

interface TunnelState {
	readonly timeMs: number;
	readonly tunnelLength: number;
}

// How many pixels of the tunnel each crawler has behind it, in the order in which they come in: the newest first. Its age says how far it would be,
// but it keeps a gap to the crawler ahead of it in its lane, so they queue instead of lying in a heap. The gap shrinks when a queue would fill the
// tunnel.
export function crawlerDistances(newestFirst: readonly Crawler[], { timeMs, tunnelLength }: TunnelState): readonly number[] {
	const gap = Math.min(MAX_GAP_PX, (tunnelLength * MAX_QUEUE_FRACTION) / (newestFirst.length || 1));
	const lastDistanceByLane = new Map<number, number>();
	const oldestFirst = newestFirst.toReversed().map(({ drawnAtMs, lane }) => {
		const distanceByAge = tunnelProgress((timeMs - drawnAtMs) / 1000) * tunnelLength;
		const distanceAhead = lastDistanceByLane.get(lane);
		const distance = distanceAhead === undefined ? distanceByAge : Math.min(distanceByAge, distanceAhead - gap);
		lastDistanceByLane.set(lane, distance);
		return Math.max(0, distance);
	});
	return oldestFirst.toReversed();
}
