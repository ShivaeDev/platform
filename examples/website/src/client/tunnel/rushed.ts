import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";

const BACK_MS = 1200;
const THERE_MS = 9000;

export function smooth(share: number) {
	const within = Math.min(1, Math.max(0, share));
	return within * within * (3 - 2 * within);
}

// How many seconds the tunnel is ahead of the real time, for somebody who wants to see all of it at once.
export function rushed(since: number) {
	return JANITOR_COMES_AFTER_SECONDS * 1.05 * (smooth(since / THERE_MS) - smooth((since - THERE_MS) / BACK_MS));
}

export function isRushed(since: number) {
	return since < THERE_MS + BACK_MS;
}
