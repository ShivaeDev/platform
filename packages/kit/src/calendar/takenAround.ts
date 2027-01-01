import { Array as Arr, DateTime } from "effect";
import { midnight } from "#calendar/midnight.ts";
import { holds, type Span } from "#calendar/span.ts";

// The days to cross out on the page of a month, which shows at most six days of the month before and of the one after.
export function takenAround(month: string, taken: readonly Span[]) {
	return Arr.makeBy(44, (at) => DateTime.add(midnight(month), { days: at - 6 })).filter((date) => {
		const day = DateTime.formatIsoDateUtc(date);
		return taken.some((each) => holds(each, day));
	});
}
