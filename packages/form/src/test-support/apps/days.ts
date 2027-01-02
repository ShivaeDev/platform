import { Schema } from "effect";
import { Day, Days } from "@shivaedev/identity/day.ts";
import { LaterGrid } from "@shivaedev/kit/adapters/LaterGrid.ts";

await LaterGrid.preload();

export const TODAY = Day.make("2027-01-11");

export const Loan = Schema.Struct({ days: Days, toolId: Schema.Number });

// Days of January 2027, or whole dates.
export function days(from: string, to = from) {
	const [first = "", last = ""] = [from, to].map((day) => (day.length === 2 ? `2027-01-${day}` : day));
	return Days.make({ from: Day.make(first), to: Day.make(last) });
}

// Intl puts narrow spaces around the dash.
export function plainly(words: string) {
	return words.replaceAll(/\s/gu, " ");
}
