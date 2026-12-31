import * as Effect from "effect/Effect";
import { type DeeplyAllowMatchers, expect } from "vitest";
import { anyCutShort, differingRows } from "#server/differingRows.ts";
import { FailedReadout } from "#server/FailedReadout.ts";
import { exactly, matches, never } from "#server/matches.ts";
import type { NumericBound } from "#server/outcomeMatchers.ts";
import { isMatcher, quoted } from "#server/render.ts";

type NativeMatcher = Exclude<DeeplyAllowMatchers<number>, number>;
export type Expected<T> =
	| NativeMatcher
	| (T extends readonly unknown[]
			? { readonly [TKey in keyof T]: Expected<T[TKey]> }
			: T extends object
				? { readonly [TKey in keyof T]?: Expected<T[TKey]> }
				: T | (T extends number ? NumericBound : never));

// A field that settles to itself keeps the object it is in, because a copy loses what is not a field, as in a typed array.
function settledFields(actual: object, expected: object, ancestors: ReadonlySet<object>): object {
	const fields = Object.entries(expected).map(([key, item]) => [key, settled(Reflect.get(actual, key), item, ancestors)] as const);
	if (fields.every(([key, item]) => Object.is(item, Reflect.get(expected, key)))) {
		return expected;
	}
	const copy: object = Object.create(Object.getPrototypeOf(expected));
	return Object.assign(copy, Object.fromEntries(fields));
}

function isEmptyObject(value: object): boolean {
	return Object.keys(value).length === 0 && ![Array, Date, Error, Map, Set].some((type) => value instanceof type);
}

// Vitest's diff recurses without end when a matching containing matcher reaches it on both sides, which toMatchObject's
// failure puts there, so each matching matcher gives way to the value it matched before the comparison.
function settled(actual: unknown, expected: unknown, ancestors: ReadonlySet<object>): unknown {
	if (actual instanceof FailedReadout) {
		return never(quoted(expected));
	}
	if (isMatcher(expected)) {
		return matches(actual, expected) ? actual : expected;
	}
	if (typeof expected !== "object" || expected === null || ancestors.has(expected)) {
		return expected;
	}
	if (isEmptyObject(expected) || (Array.isArray(actual) && !Array.isArray(expected))) {
		return exactly(expected, actual);
	}
	if (typeof actual !== "object" || actual === null || expected instanceof Error) {
		return expected;
	}
	const inside = new Set([...ancestors, expected]);
	if (Array.isArray(expected) && Array.isArray(actual)) {
		return expected.map((item, index) => settled(actual[index], item, inside));
	}
	if (expected instanceof Map && actual instanceof Map) {
		return new Map([...expected].map(([key, item]) => [key, settled(actual.get(key), item, inside)]));
	}
	return settledFields(actual, expected, inside);
}

export const assertOutcomes = Effect.fnUntraced(function* (actual: readonly Record<string, unknown>[], expected: readonly Record<string, unknown>[]) {
	const rows = expected.map((row, index) =>
		Object.fromEntries(Object.entries(row).map(([label, value]) => [label, settled(actual[index]?.[label], value, new Set())])),
	);
	const shown = actual.map((row) =>
		Object.fromEntries(Object.entries(row).map(([label, seen]) => [label, seen instanceof FailedReadout ? seen.text : seen])),
	);
	yield* Effect.try({
		catch: (error) => {
			if (error instanceof Error) {
				error.message = differingRows(actual, rows) || error.message;
				Object.assign(error, { showDiff: anyCutShort(actual, rows) });
				error.cause ??= actual.flatMap(Object.values).find((seen) => seen instanceof FailedReadout)?.error;
			}
			return error;
		},
		try: () => expect(shown).toMatchObject(rows),
	}).pipe(Effect.orDie);
});
