// One for the whole page, because making it costs more than all else that a calendar does while a mouse moves over it.
// The calendar counts by this one in every country, and its words stand below it.
const DATES = new Intl.DateTimeFormat(undefined, { calendar: "gregory", dateStyle: "medium", timeZone: "UTC" });

// "Jan 12 – 15, 2027" in the words of the reader, and one date for one day.
export function whenOf(from: string, to = from) {
	return DATES.formatRange(Date.parse(from), Date.parse(to));
}
