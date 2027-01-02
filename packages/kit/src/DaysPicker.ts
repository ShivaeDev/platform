import type { Html } from "effect/ui/html";
import type { Days } from "#calendar/Day.ts";
import { type CalendarOptions, calendarField, type SaysToday } from "#calendar/field.ts";
import type { FieldOptions } from "#Field.ts";
import type { Lacking } from "#needs.ts";

// It runs nothing by itself: the first press already is a pick, of one day, and would be saved before somebody has pressed the last.
interface Options<M> extends FieldOptions {
	readonly onPick: (days: Days) => M;
	readonly value: Days | null;
}

// From one day to another, both included. The first press picks one day, the second makes it longer.
export function DaysPicker<M, TToday = never, TTaken = never>(
	h: Html.H<M>,
	words: Lacking<TToday, SaysToday>,
	options: CalendarOptions<TToday, TTaken> & Options<M>,
): ReturnType<typeof calendarField<M>>;
export function DaysPicker<M>(h: Html.H<M>, words: string, options: CalendarOptions & Options<M>) {
	return calendarField(h, words, { ...options, several: true });
}
