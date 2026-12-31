import { FailedReadout } from "#server/FailedReadout.ts";
import { isMatcher, matches } from "#server/matches.ts";
import { describeValue } from "#server/render.ts";

const SHORT = 60;
const LEAD = 20;
const REFUSED = /^(?:failed|died) with /u;

type Rows = readonly Record<string, unknown>[];

export function quoted(value: unknown): string {
	if (typeof value === "string") {
		return JSON.stringify(value);
	}
	return value instanceof RegExp ? String(value) : describeValue(value);
}

export function written(value: unknown): string {
	if (!isMatcher(value)) {
		return quoted(value);
	}
	return "toAsymmetricMatcher" in value && typeof value.toAsymmetricMatcher === "function"
		? String(value.toAsymmetricMatcher())
		: `${String(value)} ${quoted(Reflect.get(value, "sample"))}`;
}

function brief(value: unknown, other: unknown): string {
	const text = written(value);
	if (text.length <= SHORT) {
		return text;
	}
	const against = written(other);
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

function differing(actual: Rows, expected: Rows) {
	return expected
		.flatMap((row, index) => Object.entries(row).map(([label, value]) => ({ label, seen: actual[index]?.[label], value })))
		.filter(({ seen, value }) => !matches(seen, value));
}

export function anyCutShort(actual: Rows, expected: Rows): boolean {
	return differing(actual, expected).some(({ seen, value }) => [seen, value].some((side) => written(side).length > SHORT));
}

export function differingRows(actual: Rows, expected: Rows): string {
	return differing(actual, expected)
		.map(({ label, seen, value }) => `${label}: expected ${brief(value, seen)}, but ${got(seen, value)}`)
		.join("\n");
}
