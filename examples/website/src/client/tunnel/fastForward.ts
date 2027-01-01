import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";

const FAST_FORWARD_MS = 9000;
const REWIND_MS = 1200;
// During a fast forward, each piece of chalk turns to dust when its 15 minutes are over. That takes this long on the tunnel's sped-up clock, and a
// fraction of a second on the screen.
export const FAST_FORWARD_DUST_SECONDS = 45;

export function easeInOut(fraction: number) {
	const clamped = Math.min(1, Math.max(0, fraction));
	return clamped * clamped * (3 - 2 * clamped);
}

// How many seconds the picture of the tunnel is ahead of the real time, `elapsedMs` after a visitor pressed "See 15 minutes in 9 seconds". The
// tunnel's clock runs until even the newest piece of chalk is 15 minutes old and has turned to dust, and then quickly back to the real time.
export function fastForwardSeconds(elapsedMs: number) {
	const progress = easeInOut(elapsedMs / FAST_FORWARD_MS) - easeInOut((elapsedMs - FAST_FORWARD_MS) / REWIND_MS);
	return (NOTE_LIFETIME_SECONDS + FAST_FORWARD_DUST_SECONDS) * progress;
}

export function isFastForwarding(elapsedMs: number) {
	return elapsedMs < FAST_FORWARD_MS + REWIND_MS;
}
