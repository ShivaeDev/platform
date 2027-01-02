import { isFormatted, type SheetCell } from "#SheetCell.ts";

export const STYLES = { day: 2, heading: 1, moment: 3, plain: 0 };
export const OWN_STYLES = Object.keys(STYLES).length;

const MS_PER_DAY = 86_400_000;
const FIRST_DAY = Date.UTC(1899, 11, 30);
const DAY = /^\d{4}-\d{2}-\d{2}$/u;
const FIRST_SAFE_DAY = Date.UTC(1900, 2, 1);

// A text cell never runs, but Excel writes it bare into a CSV and runs it when somebody opens that. Each of these begins like a formula and could call
// a function, a program or another file, and +44 (0) 170 or -3 °C could not. The sign that Excel itself puts before a text goes in front, and the form's
// reader takes it away again, so a text that has one already gets a second.
const FORMULA = /^\s*(?:[=＝]|[-+@－＋＠].*(?:\p{L}\s*\(|\||!\$?[A-Z]{1,3}\$?\d)|'+\s*[-+=@－＋＝＠])/su;

// XML has no place for the others, and one in front of a formula would hide it.
function printable(text: string) {
	return text.replace(/(?![\t\n\r])[\p{Cc}\uFFFE\uFFFF]/gu, "");
}

export function escaped(text: string) {
	return text.replace(/_(?=x[\dA-F]{4}_)/giu, "_x005F_").replace(/[&<>"]/gu, (sign) => `&#${sign.charCodeAt(0)};`);
}

function localTime(date: Date) {
	return date.getTime() - date.getTimezoneOffset() * 60_000;
}

export function textCell(words: string, style: number) {
	const plain = printable(words);
	const text = escaped(FORMULA.test(plain) ? `'${plain}` : plain);
	return text === "" ? `<c s="${style}"/>` : `<c t="inlineStr" s="${style}"><is><t xml:space="preserve">${text}</t></is></c>`;
}

function timeCell(local: number, style: number) {
	return `<c s="${style}"><v>${(local - FIRST_DAY) / MS_PER_DAY}</v></c>`;
}

function dateCell(date: Date, style: number) {
	const local = localTime(date);
	if (Number.isNaN(local)) {
		return textCell("", style);
	}
	return local >= FIRST_SAFE_DAY ? timeCell(local, STYLES.moment) : textCell(new Date(local).toISOString().slice(0, 16).replace("T", " "), style);
}

function wordsCell(words: string, style: number) {
	const day = DAY.test(words) ? new Date(words) : undefined;
	const isDay = day !== undefined && !Number.isNaN(day.getTime()) && day.toISOString().startsWith(words) && day.getTime() >= FIRST_SAFE_DAY;
	return isDay ? timeCell(day.getTime(), STYLES.day) : textCell(words, style);
}

export function cellOf(cell: SheetCell, style: number): string {
	if (cell instanceof Date) {
		return dateCell(cell, style);
	}
	const value = isFormatted(cell) ? cell.value : cell;
	return typeof value === "number" && Number.isFinite(value) ? `<c s="${style}"><v>${value}</v></c>` : wordsCell(String(value), style);
}
