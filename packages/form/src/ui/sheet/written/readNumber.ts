import { decimalOf, isNumber, tidy } from "#ui/sheet/written/decimalOf.ts";
import type { Read, Writing } from "#ui/sheet/written/Writing.ts";

const SECONDS: Readonly<Record<string, number>> = { h: 3600, hour: 3600, min: 60, minute: 60, s: 1, sec: 1, second: 1 };
const LENGTH = /^(?<minus>-?)(?<hours>\d+):(?<minutes>\d{2})(?::(?<seconds>\d{2}))?$/u;

function withoutUnit(given: string, unit: string) {
	const text = given.trim();
	return tidy(unit !== "" && text.toLowerCase().endsWith(unit.toLowerCase()) ? text.slice(0, -unit.length) : text);
}

// 1:30 in a column of hours is 1.5.
function readLength(text: string, unit: string) {
	const { hours, minus = "", minutes, seconds = "0" } = LENGTH.exec(text)?.groups ?? {};
	const each = SECONDS[unit.toLowerCase().replace(/(?<=..)s$/u, "")];
	if (hours === undefined || each === undefined) {
		return;
	}
	const all = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
	return `${minus}${Number((all / each).toPrecision(12))}`;
}

export function readNumber(given: string, { decimal }: Pick<Writing, "decimal">, unit = ""): Read {
	const text = withoutUnit(given, unit);
	const length = readLength(text, unit);
	if (length !== undefined || !isNumber(text)) {
		return { text: length ?? text };
	}
	const point = decimalOf(text) ?? (decimal === "mixed" ? undefined : decimal);
	if (point === undefined && /[.,]/u.test(text)) {
		return { unclear: "decimal", wrong: `Nobody can tell whether ${text} has thousands or decimals. Write it without the sign` };
	}
	const plain = text.replace(point === "," ? /[.'’\s]/gu : /[,'’\s]/gu, "").replace(",", ".");
	return { text: plain.replace(/^(?<amount>.*)-$/u, "-$<amount>") };
}
