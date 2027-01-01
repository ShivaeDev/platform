import { FLIGHT_MS, PIECE_MS, SWEEPS_MS } from "#client/drawing.ts";
import type { Mark } from "#client/painting/marks.ts";

// A mark as the canvas has it: since when, and how much of its way was there before.
export interface Seen {
	readonly from: number;
	readonly isLonger: boolean;
	readonly mark: Mark;
	readonly since: number;
}

export function startOf({ gone, how }: Mark, last: Mark | undefined) {
	if (how === "goes") {
		return last?.gone ?? gone;
	}
	return last?.how === how ? last.way : 0;
}

function lasts({ how, points }: Mark) {
	const writing = Math.min(2600, 500 + points.length * 16);
	return { fades: 400, goes: SWEEPS_MS, grows: PIECE_MS, now: 0, plays: writing }[how];
}

export function progress({ mark, since }: Seen, now: number) {
	const starts = mark.how === "plays" ? FLIGHT_MS : 0;
	return Math.min(1, Math.max(0, (now - since - starts) / (lasts(mark) || 1)));
}

export function isSame({ gone, how, key, way }: Mark, other: Mark | undefined) {
	return how === other?.how && key === other.key && way === other.way && gone === other.gone;
}

const RESTS_MS = 700;

// Whether nothing will change on it for a while. A line or a rub that somebody makes right now gets longer again soon.
export function isCalm(one: Seen, now: number) {
	return progress(one, now) === 1 && !(one.isLonger && now - one.since < RESTS_MS);
}
