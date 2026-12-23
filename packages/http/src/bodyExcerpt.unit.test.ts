import { describe, expect, it } from "vitest";
import { bodyExcerpt } from "#bodyExcerpt.ts";

function bytes(text: string) {
	return new TextEncoder().encode(text);
}

describe("bodyExcerpt", () => {
	it("drops the word a cut split and marks the cut", () => {
		expect(bodyExcerpt(bytes('{"error":"invalid_grant","hint":"eyJhbGciOi'), true)).toBe('{"error":"invalid_grant","hint":"…');
	});

	it("drops a multibyte character the cut split instead of replacing it", () => {
		expect(bodyExcerpt(bytes("total: €").subarray(0, 8), true)).toBe("total:…");
	});
});
