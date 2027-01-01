import type { Html } from "effect/ui/html";
import { ChevronLeftIcon } from "@shivaedev/icon/ChevronLeftIcon.ts";
import { ChevronRightIcon } from "@shivaedev/icon/ChevronRightIcon.ts";
import type { CalendarParts } from "#calendar/table.ts";

export function calendarHead<M>(h: Html.H<M>, { months: [page], next, previous }: CalendarParts, isFirstMonth: boolean) {
	return h.div.class("kit-calendar-head").children(
		// Off for a press, but it keeps the focus of somebody who just went back with it to the first month.
		previous(h.button.class("kit-button kit-icon-button").attr("aria-label", "Previous month"))
			.disabled(false)
			.attr("aria-disabled", isFirstMonth ? "true" : undefined)
			.children(ChevronLeftIcon(h)),
		page.heading(h.div.class("kit-calendar-month")).children(page.title),
		next(h.button.class("kit-button kit-icon-button").attr("aria-label", "Next month")).children(ChevronRightIcon(h)),
	);
}
