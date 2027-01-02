import { DateTime } from "effect";
import type { Html } from "effect/ui/html";
import { ChevronLeftIcon } from "@shivaedev/icon/ChevronLeftIcon.ts";
import { ChevronRightIcon } from "@shivaedev/icon/ChevronRightIcon.ts";
import { trusted } from "#adapters/trusted.ts";
import type { Month } from "#calendar/Day.ts";
import { midnight } from "#calendar/midnight.ts";
import { IconLink } from "#IconLink.ts";

interface MonthLinksOptions {
	readonly href: (month: Month) => string;
}

function monthsLater(month: Month, months: number): Month {
	return trusted<Month>(DateTime.formatIsoDateUtc(DateTime.add(midnight(`${month}-01`), { months })).slice(0, 7));
}

// To the month before and the one after, for a page that shows one month and says in its heading which.
// Each month has links of its own, so the focus goes to the next one in the same place and not to the top of the page.
export function MonthLinks<M>(h: Html.H<M>, month: Month, { href }: MonthLinksOptions) {
	return h.nav
		.class("kit-row")
		.attr("aria-label", "Months")
		.children(
			IconLink(h, "Previous month", { href: href(monthsLater(month, -1)), icon: ChevronLeftIcon }).key(`before ${month}`),
			IconLink(h, "Next month", { href: href(monthsLater(month, 1)), icon: ChevronRightIcon }).key(`after ${month}`),
		);
}
