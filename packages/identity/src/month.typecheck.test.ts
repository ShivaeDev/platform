import { addMonths, daysOfMonth, monthOf } from "#month.ts";

// @ts-expect-error A month that nobody checked.
addMonths("2026-12", 1);
// @ts-expect-error A moment is in another month in another zone.
monthOf(new Date(0).toISOString());
// @ts-expect-error A day is no month.
daysOfMonth("2026-12-01");
