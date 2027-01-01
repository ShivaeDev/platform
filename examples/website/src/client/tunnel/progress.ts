import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";

const LIVELY_PHASE_SECONDS = 30;
const LIVELY_PHASE_FRACTION = 0.39;
const QUIET_PHASE_SECONDS = NOTE_LIFETIME_SECONDS - 2 * LIVELY_PHASE_SECONDS;
const QUIET_PHASE_SCALE = 0.6;
const RESIZE_SECONDS = 6;

function clampFraction(value: number) {
	return Math.min(1, Math.max(0, value));
}

// Which fraction of the tunnel a piece of chalk has crawled at this age. In its first and its last half minute it crawls fast, 39% of the tunnel each
// time, so that visitors see it move. In the 14 quiet minutes between them it covers the rest.
export function tunnelProgress(ageSeconds: number) {
	const arrival = clampFraction(ageSeconds / LIVELY_PHASE_SECONDS) * LIVELY_PHASE_FRACTION;
	const quiet = clampFraction((ageSeconds - LIVELY_PHASE_SECONDS) / QUIET_PHASE_SECONDS) * (1 - 2 * LIVELY_PHASE_FRACTION);
	const departure = clampFraction((ageSeconds - LIVELY_PHASE_SECONDS - QUIET_PHASE_SECONDS) / LIVELY_PHASE_SECONDS) * LIVELY_PHASE_FRACTION;
	return arrival + quiet + departure;
}

// Crawlers are smaller in the quiet phase, when many of them wait close together. They change size around its start and its end.
export function crawlerScale(ageSeconds: number) {
	const quietStart = LIVELY_PHASE_SECONDS;
	const quietEnd = LIVELY_PHASE_SECONDS + QUIET_PHASE_SECONDS;
	const shrunk = clampFraction((ageSeconds - quietStart) / RESIZE_SECONDS + 0.5);
	const notYetRegrown = clampFraction((quietEnd - ageSeconds) / RESIZE_SECONDS + 0.5);
	return 1 - (1 - QUIET_PHASE_SCALE) * shrunk * notYetRegrown;
}
