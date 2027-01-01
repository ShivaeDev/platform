import { Equal } from "effect";
import type { Span } from "#calendar/span.ts";

// A tool that should be back already is taken until today, which is longer than its booking says.
export function isMine(each: Span, mine: Span, min: string | undefined) {
	return Equal.equals(each, mine) || (min !== undefined && mine.to < min && each.from === mine.from);
}
