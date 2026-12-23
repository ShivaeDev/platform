import * as Formatter from "effect/Formatter";
import * as Result from "effect/Result";
import { expect } from "vitest";

const MATCHER = Symbol.for("jest.asymmetricMatcher");

export function isMatcher(value: unknown): value is object {
	return typeof value === "object" && value !== null && "$$typeof" in value && value.$$typeof === MATCHER;
}

// A matcher's own asymmetricMatch skips the equality testers toMatchObject applies, such as those for Sets and Maps.
export function matches(actual: unknown, matcher: unknown): boolean {
	return Result.isSuccess(Result.try(() => expect({ value: actual }).toMatchObject({ value: matcher })));
}

// toMatchObject asks only for the keys of an expected object, so one without keys matches everything, and any object
// can match a list. Such an object matches only what equals it.
export function exactly(expected: object, actual: unknown): unknown {
	return Result.isSuccess(Result.try(() => expect({ value: actual }).toEqual({ value: expected }))) ? actual : never(Formatter.format(expected));
}

export function never(shown: string): object {
	return {
		$$typeof: MATCHER,
		asymmetricMatch: () => false,
		toAsymmetricMatcher: () => shown,
		toString: () => "never",
	};
}
