import { DateTime, Effect } from "effect";

// A kit states its clock before any Effect runs.
export function present(): DateTime.Utc {
	return Effect.runSync(DateTime.now);
}
