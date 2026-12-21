import * as Effect from "effect/Effect";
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) {
		return false;
	}
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

// A matcher's own asymmetricMatch skips the equality testers toMatchObject applies, such as those for Sets and Maps.
function matches(actual: unknown, matcher: unknown): boolean {
	return Result.isSuccess(Result.try(() => expect({ value: actual }).toMatchObject({ value: matcher })));
}

// Vitest's diff recurses without end when a matching containing matcher reaches it on both sides, which toMatchObject's
// failure puts there, so each matching matcher gives way to the value it matched before the comparison.
function settled(actual: unknown, expected: unknown, ancestors: ReadonlySet<object>): unknown {
	if (isMatcher(expected)) {
		return matches(actual, expected) ? actual : expected;
	}
	if (typeof expected !== "object" || expected === null || ancestors.has(expected) || typeof actual !== "object" || actual === null) {
		return expected;
	}
	const inside = new Set([...ancestors, expected]);
	if (Array.isArray(expected) && Array.isArray(actual)) {
		return expected.map((item, index) => settled(actual[index], item, inside));
	}
	if (isPlainObject(expected)) {
		return Object.fromEntries(Object.entries(expected).map(([key, item]) => [key, settled(Reflect.get(actual, key), item, inside)]));
	}
	return expected;
}

export const assertOutcomes = Effect.fnUntraced(function* (actual: readonly Record<string, unknown>[], expected: readonly Record<string, unknown>[]) {
	const rows = expected.map((row, index) =>
		Object.fromEntries(Object.entries(row).map(([label, value]) => [label, settled(actual[index]?.[label], value, new Set())])),
	);
	yield* Effect.sync(() => expect(actual).toMatchObject(rows));
});
