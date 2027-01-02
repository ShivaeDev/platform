import { DateTime, Option } from "effect";

// Effect's calendar asks for moments and counts in UTC, so a day is its midnight there.
export function midnight(day: string) {
	return Option.getOrThrow(DateTime.make(day));
}
