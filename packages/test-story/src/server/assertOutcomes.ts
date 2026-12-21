import * as Effect from "effect/Effect";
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

interface Matcher {
	readonly asymmetricMatch: (actual: unknown) => boolean;
}

const MATCHER = Symbol.for("jest.asymmetricMatcher");

function isMatcher(value: unknown): value is Matcher {
	return typeof value === "object" && value !== null && "$$typeof" in value && value.$$typeof === MATCHER;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) {
		return false;
	}
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

// Vitest's diff recurses without end when a matching containing matcher reaches it on both sides, which toMatchObject's
// failure puts there, so each matching matcher gives way to the value it matched before the comparison.
function settled(actual: unknown, expected: unknown): unknown {
	if (isMatcher(expected)) {
		return expected.asymmetricMatch(actual) ? actual : expected;
	}
	if (Array.isArray(expected) && Array.isArray(actual)) {
		return expected.map((item, index) => settled(actual[index], item));
	}
	if (isPlainObject(expected) && typeof actual === "object" && actual !== null) {
		return Object.fromEntries(Object.entries(expected).map(([key, item]) => [key, settled(Reflect.get(actual, key), item)]));
	}
	return expected;
}

export const assertOutcomes = Effect.fnUntraced(function* (actual: readonly Record<string, unknown>[], expected: readonly Record<string, unknown>[]) {
	const rows = expected.map((row, index) =>
		Object.fromEntries(Object.entries(row).map(([label, value]) => [label, settled(actual[index]?.[label], value)])),
	);
	yield* Effect.sync(() => expect(actual).toMatchObject(rows));
});
