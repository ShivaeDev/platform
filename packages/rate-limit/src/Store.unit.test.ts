import { expect, it } from "vitest";
import { isRetryable } from "@shivaedev/errors/infrastructure.ts";
import { StoreError } from "#Store.ts";

for (const [name, cause] of [
	["a retryable cause", { isRetryable: true, message: "connection reset" }],
	["a cause that does not state whether a retry helps", new Error("connection reset")],
] as const) {
	it(`a store failure over ${name} is retryable, so a boundary answers it as ServiceUnavailable`, () => {
		expect(isRetryable(new StoreError({ cause }))).toBe(true);
	});
}

it("a store failure over a cause that states it is not retryable is not retryable", () => {
	const failure = new StoreError({ cause: { isRetryable: false, message: "relation rate_limit_windows does not exist" } });

	expect(isRetryable(failure)).toBe(false);
});
