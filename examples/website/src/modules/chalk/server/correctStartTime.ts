import { DateTime } from "effect";

// Chalk and the wiper cover each other in the order in which visitors began them, but saves can arrive in another order. So the browser sends
// the time of the start, and because its clock can be wrong, the server moves that time into the last few minutes before the save.
export function correctStartTime(beganAt: DateTime.Utc, savedAt: DateTime.Utc) {
	return DateTime.clamp(beganAt, { maximum: savedAt, minimum: DateTime.subtract(savedAt, { minutes: 5 }) });
}
