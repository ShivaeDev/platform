import { expect, it } from "vitest";
import { isRetryable } from "#infrastructure.ts";

it("only a failure that says so itself is retryable", () => {
	const failures = [{ isRetryable: true }, { isRetryable: false }, { isRetryable: "yes" }, new Error("disk full"), "disk full", null];

	expect(failures.map(isRetryable)).toStrictEqual([true, false, false, false, false, false]);
});
