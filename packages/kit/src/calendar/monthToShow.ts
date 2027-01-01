import type { Span } from "#calendar/span.ts";

// Days that are over cannot be pressed, so a booking that began last month opens where its last day can still move.
export function monthToShow({ min = "", today, value }: { readonly min: string | undefined; readonly today: string; readonly value: Span | null }) {
	const day = value?.from ?? today;
	return `${(day < min ? min : day).slice(0, 7)}-01`;
}
