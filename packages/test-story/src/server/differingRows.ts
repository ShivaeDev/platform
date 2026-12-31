import { type Difference, differences } from "#server/differences.ts";
import { FailedReadout } from "#server/FailedReadout.ts";
import { quoted } from "#server/render.ts";

const SHORT = 60;
const FIELDS = 3;
const LEAD = 20;
const REFUSED = /^(?:failed|died) with /u;

type Rows = readonly Record<string, unknown>[];

function brief(value: unknown, other: unknown): string {
	const text = quoted(value);
	if (text.length <= SHORT) {
		return text;
	}
	const against = quoted(other);
	const difference = [...text].findIndex((character, index) => character !== against[index]);
	const from = typeof value === "string" && typeof other === "string" ? Math.max(0, difference - LEAD) : 0;
	return `${from === 0 ? "" : "…"}${text.slice(from, from + SHORT)}${from + SHORT < text.length ? "…" : ""}`;
}

function isRefusal(value: unknown): boolean {
	return typeof value === "string" && REFUSED.test(value);
}

function got(actual: unknown, expected: unknown): string {
	if (actual instanceof FailedReadout) {
		return actual.text;
	}
	if (!isRefusal(expected) || isRefusal(actual)) {
		return `got ${brief(actual, expected)}`;
	}
	return actual === undefined ? "it was allowed" : `it was allowed and answered ${brief(actual, expected)}`;
}

function differing(actual: Rows, expected: Rows): readonly (readonly Difference[])[] {
	return expected.flatMap((row, index) => Object.entries(row).map(([label, value]) => differences({ label, seen: actual[index]?.[label], value })));
}

export function anyCutShort(actual: Rows, expected: Rows): boolean {
	return differing(actual, expected).some(
		(found) => found.length > FIELDS || found.some(({ seen, value }) => [seen, value].some((side) => quoted(side).length > SHORT)),
	);
}

export function differingRows(actual: Rows, expected: Rows): string {
	return differing(actual, expected)
		.flatMap((found) => found.slice(0, FIELDS))
		.map(({ label, seen, value }) => `${label}: expected ${brief(value, seen)}, but ${got(seen, value)}`)
		.join("\n");
}
