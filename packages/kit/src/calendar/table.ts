import { DateTime } from "effect";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Calendar } from "effect/ui/kit";
import { notesOn } from "#calendar/notesOn.ts";
import { holds, type Span } from "#calendar/span.ts";

export type CalendarParts = Component.Headless.Parts<typeof Calendar>;

interface Shown<M> {
	readonly id: string;
	// Only while a first day waits for its last, so that a mouse that just passes costs nothing.
	readonly onPoint: ((day: string) => M) | undefined;
	// The days that a press on the day somebody points at would pick.
	readonly reached: Span | null;
	readonly several: boolean;
	readonly taken: readonly Span[];
	readonly value: Span | null;
}

function flag(is: boolean) {
	return is ? "" : undefined;
}

function dayCell<M>(
	h: Html.H<M>,
	page: CalendarParts["months"][0],
	date: DateTime.Utc,
	number: string,
	{ id, onPoint, reached, taken, value }: Shown<M>,
) {
	const day = DateTime.formatIsoDateUtc(date);
	const isIn = holds(value, day);
	const notes = notesOn(day, { taken, value }).map((note) => `${id}-${note}`);
	const button = page
		.day({ date, element: h.button })
		.attrs({
			"aria-describedby": notes.length === 0 ? undefined : notes.join(" "),
			"data-end": flag(day === value?.to),
			"data-in": flag(isIn),
			"data-reach": flag(!isIn && holds(reached, day)),
			"data-start": flag(day === value?.from),
		})
		.on("focus", () => onPoint?.(day))
		.on("pointerenter", ({ pointerType }) => (pointerType === "touch" ? undefined : onPoint?.(day)));
	return page.cell({ date, element: h.td }).attr("aria-selected", `${isIn}`).children(button.children(number));
}

export function calendarTable<M>(h: Html.H<M>, { dayNumber, months: [page], weekday, weekdays }: CalendarParts, shown: Shown<M>) {
	return page
		.grid(h.table.attr("aria-multiselectable", shown.several ? "true" : undefined))
		.children(
			h.thead(h.tr(...weekdays.map(({ short }, index) => weekday({ element: h.th, index }).children(short)))),
			h.tbody(...page.weeks.map((week) => h.tr(...week.map((date) => dayCell(h, page, date, dayNumber(date), shown))))),
		);
}
