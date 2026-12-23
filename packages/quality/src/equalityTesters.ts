import * as Equal from "effect/Equal";
import * as Redacted from "effect/Redacted";
import { expect } from "vitest";

// This line exists only to select every test.
const installed = Symbol.for("@shivaedev/quality/equalityTesters");

function sameCause(actual: Error, expected: Error, testers: readonly unknown[]): boolean {
	const matcher: { readonly asymmetricMatch: (other: unknown, testers: readonly unknown[]) => boolean } = expect.objectContaining({
		cause: actual.cause,
	});
	return expected.cause === undefined || matcher.asymmetricMatch({ cause: expected.cause }, testers);
}

// A run without isolation loads this file once per test file, and Vitest keeps every tester it is given.
if (Reflect.get(globalThis, installed) !== true) {
	Reflect.set(globalThis, installed, true);
	expect.addEqualityTesters([
		// `yield*` makes an Effect error iterable, and Vitest compares iterables by enumerable fields, which a message and a cause are not.
		(actual, expected, testers) =>
			!(actual instanceof Error && expected instanceof Error) || (actual.message === expected.message && sameCause(actual, expected, testers))
				? undefined
				: false,
		(actual, expected) => (Redacted.isRedacted(actual) && Redacted.isRedacted(expected) ? Equal.equals(actual, expected) : undefined),
	]);
}
