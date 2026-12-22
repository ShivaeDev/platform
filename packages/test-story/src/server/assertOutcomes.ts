import * as Effect from "effect/Effect";
import * as Formatter from "effect/Formatter";
import * as Result from "effect/Result";
import { type DeeplyAllowMatchers, expect } from "vitest";
import type { NumericBound } from "#server/outcomeMatchers.ts";

type NativeMatcher = Exclude<DeeplyAllowMatchers<number>, number>;
export type Expected<T> =
	| NativeMatcher
	| (T extends readonly unknown[]
			? { readonly [TKey in keyof T]: Expected<T[TKey]> }
			: T extends object
				? { readonly [TKey in keyof T]?: Expected<T[TKey]> }
				: T | (T extends number ? NumericBound : never));

const MATCHER = Symbol.for("jest.asymmetricMatcher");

function isMatcher(value: unknown): boolean {
	return typeof value === "object" && value !== null && "$$typeof" in value && value.$$typeof === MATCHER;
}

// A matcher's own asymmetricMatch skips the equality testers toMatchObject applies, such as those for Sets and Maps.
function matches(actual: unknown, matcher: unknown): boolean {
	return Result.isSuccess(Result.try(() => expect({ value: actual }).toMatchObject({ value: matcher })));
}

// toMatchObject asks only for the keys of an expected object, so one without keys matches everything, and any object
// can match a list. Such an object matches only what equals it.
function exactly(expected: object, actual: unknown): unknown {
	return Result.isSuccess(Result.try(() => expect({ value: actual }).toEqual({ value: expected })))
		? actual
		: {
				$$typeof: MATCHER,
				asymmetricMatch: () => false,
				toAsymmetricMatcher: () => Formatter.format(expected),
				toString: () => "exactly",
			};
}

// A field that settles to itself keeps the object it is in, because a copy loses what is not a field, as in a typed array.
function settledFields(actual: object, expected: object, ancestors: ReadonlySet<object>): object {
	const fields = Object.entries(expected).map(([key, item]) => [key, settled(Reflect.get(actual, key), item, ancestors)] as const);
	return fields.every(([key, item]) => Object.is(item, Reflect.get(expected, key)))
		? expected
		: Object.assign(Object.create(Object.getPrototypeOf(expected)), Object.fromEntries(fields));
}

function isEmptyObject(value: object): boolean {
	return Object.keys(value).length === 0 && ![Array, Date, Error, Map, Set].some((type) => value instanceof type);
}

// Vitest's diff recurses without end when a matching containing matcher reaches it on both sides, which toMatchObject's
// failure puts there, so each matching matcher gives way to the value it matched before the comparison.
function settled(actual: unknown, expected: unknown, ancestors: ReadonlySet<object>): unknown {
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
	yield* Effect.sync(() => expect(actual).toMatchObject(rows));
});
