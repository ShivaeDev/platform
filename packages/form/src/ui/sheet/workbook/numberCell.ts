import type { Cell } from "#ui/sheet/Cell.ts";
import type { Format } from "#ui/sheet/workbook/formatOf.ts";

const DAY_SECONDS = 86_400;
const DAYS_TO_1904 = 1462;
// Excel counts a 29 February 1900, which never was.
const AFTER_THE_GAP = 61;
const LAST_DAY = 2_958_465;
const LONGEST_LENGTH = 10_000;
// A sum such as 0.1 + 0.2 is stored with more.
const SHOWN_DIGITS = 15;
const MOST_DIGITS = 10 ** SHOWN_DIGITS;

function two(part: number) {
	return String(part).padStart(2, "0");
}

function clockOf(days: number) {
	const all = Math.round(Math.abs(days) * DAY_SECONDS);
	const seconds = all % 60;
	return `${days < 0 ? "-" : ""}${two(Math.floor(all / 3600))}:${two(Math.floor(all / 60) % 60)}${seconds === 0 ? "" : `:${two(seconds)}`}`;
}

function since1900(serial: number, from1904: boolean) {
	if (from1904) {
		return serial + DAYS_TO_1904;
	}
	return serial < AFTER_THE_GAP ? serial + 1 : serial;
}

function dayOf(serial: number, from1904: boolean) {
	const seconds = Math.round(since1900(serial, from1904) * DAY_SECONDS);
	const [day = "", clock = ""] = new Date(Date.UTC(1899, 11, 30) + seconds * 1000).toISOString().slice(0, 19).split("T");
	return clock === "00:00:00" ? day : `${day}T${clock.replace(/:00$/u, "")}`;
}

function dayCell(stored: number, whole: boolean, from1904: boolean): Cell {
	if (stored < 0 || stored > LAST_DAY) {
		return { shown: String(stored), value: null, wrong: "No day has this number. Write the day again" };
	}
	if (stored === 0 && !from1904) {
		return { shown: "1900-01-00", value: null, wrong: "Excel shows an empty cell as a day here" };
	}
	const day = dayOf(stored, from1904);
	return whole ? day : { shown: day, value: day, wrong: "Excel made a day out of what was typed here. Format the cell as text and type it again" };
}

function plainCell(value: number, currency: string | undefined): Cell {
	if (Math.abs(value) >= MOST_DIGITS) {
		const wrong = "Excel keeps 15 digits of a number, so the last ones are lost. Write it as text";
		return { shown: String(BigInt(Math.round(value))), value, wrong };
	}
	return currency === undefined ? value : { currency, shown: String(value), value };
}

export function numberCell(stored: number, format: Format, from1904: boolean): Cell {
	if (!Number.isFinite(stored)) {
		return { shown: String(stored), value: null, wrong: "This is no number" };
	}
	const value = Number(stored.toPrecision(SHOWN_DIGITS));
	switch (format.is) {
		case "day":
			return dayCell(stored, format.whole, from1904);
		case "time":
			return stored < LONGEST_LENGTH || stored > LAST_DAY ? clockOf(stored) : dayOf(stored, from1904);
		case "length":
			return clockOf(stored);
		case "percent":
			return { shown: `${Number((value * 100).toPrecision(15))}%`, value };
		case "zeros":
			return { shown: String(value).padStart(format.digits, "0"), value };
		case "number":
			return plainCell(value, format.currency);
	}
}
