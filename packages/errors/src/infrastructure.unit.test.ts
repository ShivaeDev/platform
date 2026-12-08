import { Data, Result, Schema } from "effect";
import { expect, it } from "vitest";
import { isRetryable } from "#infrastructure.ts";

class LostConnection extends Data.TaggedError("LostConnection")<{ readonly message: string }> {
	get isRetryable(): boolean {
		return true;
	}
}

class DuplicateTitle extends Data.TaggedError("DuplicateTitle")<{ readonly message: string }> {
	get isRetryable(): boolean {
		return false;
	}
}

it("a failure whose isRetryable is true is retryable", () => {
	expect(isRetryable(new LostConnection({ message: "connection reset" }))).toBe(true);
});

it("a schema failure is not retryable", () => {
	const decoded = Schema.decodeUnknownResult(Schema.Number)("not a number");

	expect(Result.match(decoded, { onFailure: isRetryable, onSuccess: () => "decoded" })).toBe(false);
});

for (const [name, failure] of [
	["a failure that states it is not retryable", new DuplicateTitle({ message: "duplicate key" })],
	["an error without isRetryable", new Error("disk full")],
	["a string", "disk full"],
	["null", null],
	["a truthy isRetryable that is not true", { isRetryable: "yes" }],
] as const) {
	it(`${name} is not retryable`, () => {
		expect(isRetryable(failure)).toBe(false);
	});
}
