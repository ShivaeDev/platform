import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";

// The first and the last half minute take most of the way, so that everybody sees them move. The quiet minutes lie between them.
const SLOW = 30;
const SHARE = 0.39;
const QUIET = JANITOR_COMES_AFTER_SECONDS - 2 * SLOW;

function within(value: number) {
	return Math.min(1, Math.max(0, value));
}

// Which share of the tunnel a piece of this age has behind it.
export function along(seconds: number) {
	const comes = within(seconds / SLOW) * SHARE;
	const waits = within((seconds - SLOW) / QUIET) * (1 - 2 * SHARE);
	return comes + waits + within((seconds - SLOW - QUIET) / SLOW) * SHARE;
}

export function sizeAt(seconds: number) {
	return 1 - 0.4 * within((seconds - SLOW + 3) / 6) * within((SLOW + QUIET + 3 - seconds) / 6);
}

export function apartOn(length: number, seconds: number) {
	return (length * SHARE * seconds) / SLOW;
}
