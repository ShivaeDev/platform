import { DateTime } from "effect";

const MAX_AGE = { minutes: 5 };

// Chalk and the wiper cover each other in the order in which visitors began them, but saves can arrive in another order. So the browser sends
// the time of the start, and because its clock can be wrong, the server moves that time into the last few minutes before the save.
export function plausibleStart(beganAt: DateTime.Utc, savedAt: DateTime.Utc) {
	const earliestStart = DateTime.subtract(savedAt, MAX_AGE);
	return DateTime.min(savedAt, DateTime.max(beganAt, earliestStart));
}
