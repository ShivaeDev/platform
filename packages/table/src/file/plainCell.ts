import { DateTime } from "effect";
import type { Cell } from "#ReadColumn.ts";
import type { SheetCell } from "#SheetCell.ts";

const CLOCK = /(?<hours>\d{1,2}):(?<minutes>\d{2})/u;

// A birthday that the table shows as 12 March keeps its year to itself. A part of the app that draws itself has no text to go by.
function showsDay(text: string, [year = 0, , day = 0]: readonly number[]) {
	const numbers = (text.match(/\d+/gu) ?? []).map(Number);
	const at = numbers.indexOf(day);
	return text === "" || (at !== -1 && numbers.toSpliced(at, 1).some((each) => each === year || each === year % 100));
}

// A file has no time zones, so a time that the table shows in another zone than that of this device stays as it reads.
function showsDate(text: string, date: Date) {
	const { hours, minutes } = CLOCK.exec(text)?.groups ?? {};
	return hours === undefined
		? showsDay(text, [date.getFullYear(), date.getMonth() + 1, date.getDate()])
		: Number(hours) % 12 === date.getHours() % 12 && Number(minutes) === date.getMinutes();
}

export function plainCell<M>({ content, text, value }: Cell<M>): SheetCell {
	if (content === undefined) {
		return "";
	}
	if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value)) {
		return showsDay(text, value.split("-").map(Number)) ? value : text;
	}
	const date = DateTime.isDateTime(value) ? DateTime.toDate(value) : value;
	if (date instanceof Date) {
		return showsDate(text, date) ? date : text;
	}
	if (text !== "" || typeof value !== "boolean") {
		return text;
	}
	return value ? "Yes" : "No";
}
