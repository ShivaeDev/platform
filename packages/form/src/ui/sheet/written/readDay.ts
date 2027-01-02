import type { Read, Writing } from "#ui/sheet/written/Writing.ts";
import { withMonthNumber } from "#ui/sheet/written/withMonthNumber.ts";

const DAY = /^(?<one>\d{1,2})(?<sign>[./-])\s?(?<other>\d{1,2})\k<sign>\s?(?<year>\d{4}|\d{2})$/u;
const CLOCK = /(?<![\sT])[\sT]+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:\s?[AP]M)?$/iu;
// Outlook writes a birthday that nobody entered as 0/0/00.
const NO_DAY = /^0+(?<sign>[./-])0+\k<sign> ?0+$/u;
const LAST_CENTURY = 40;
const DATE = /^(?<year>\d{4})[-/](?<month>\d{2})[-/](?<day>\d{2})$/u;

function bareDay(given: string) {
	return given.trim().replace(CLOCK, "");
}

export function hasTime(given: string) {
	return /[1-9]/u.test(CLOCK.exec(given.trim())?.[0] ?? "");
}

export function isDate(given: string) {
	return DATE.test(bareDay(given));
}

export function couldSwap(given: string) {
	return Number(DATE.exec(bareDay(given))?.groups?.day) <= 12;
}

function partsOf(text: string) {
	const { one = "", other = "", sign, year = "" } = DAY.exec(text)?.groups ?? {};
	return { one, other, sign, year };
}

// Which of the two numbers is the day, where the text itself tells it. Points stand only where the day goes first.
export function firstOf(given: string): "day" | "month" | undefined {
	const { one, other } = partsOf(bareDay(given));
	if (Number(one) > 12) {
		return "day";
	}
	return Number(other) > 12 ? "month" : undefined;
}

export function isPointed(given: string) {
	return partsOf(bareDay(given)).sign === ".";
}

function existing(day: string): Read {
	const date = new Date(`${day}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) ? { text: day } : { wrong: "No calendar has this day" };
}

function readDate({ day, month, year }: Readonly<Record<string, string>>, swapped: boolean | undefined): Read {
	const isOpen = Number(day) <= 12 && day !== month;
	if (isOpen && swapped === undefined) {
		return { unclear: "swapped", wrong: "Excel may have swapped the day and the month" };
	}
	return existing(isOpen && swapped === true ? `${year}-${day}-${month}` : `${year}-${month}-${day}`);
}

function inFull(year: string) {
	if (year.length === 4) {
		return year;
	}
	return `${Number(year) < LAST_CENTURY ? "20" : "19"}${year}`;
}

export function readDay(given: string, { first, swapped }: Pick<Writing, "first" | "swapped">): Read {
	const text = withMonthNumber(given.trim().replace(CLOCK, "").replace(/,$/u, ""));
	if (text === "" || NO_DAY.test(text)) {
		return { text: "" };
	}
	const date = DATE.exec(text)?.groups;
	if (date !== undefined) {
		return readDate(date, swapped);
	}
	const { one, other, year } = partsOf(text);
	if (one === "") {
		return { wrong: "Write the day as 2026-12-31" };
	}
	const isSure = isPointed(text) || Number(one) === Number(other);
	const order = isSure ? "day" : (firstOf(text) ?? first);
	if (order === undefined || order === "mixed") {
		return { unclear: "first", wrong: `Nobody can tell which of ${text} is the month. Write it as 2026-12-31` };
	}
	const [day, month] = order === "day" ? [one, other] : [other, one];
	return existing(`${inFull(year)}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
}
