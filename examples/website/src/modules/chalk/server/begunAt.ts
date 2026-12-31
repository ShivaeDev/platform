import { DateTime } from "effect";

// A page says when somebody began, because chalk and wiper lie on each other in that order, and saves can come in another one.
export function begunAt(said: DateTime.Utc, now: DateTime.Utc) {
	return DateTime.min(now, DateTime.max(said, DateTime.subtract(now, { minutes: 5 })));
}
