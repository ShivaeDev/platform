import { expect, it } from "vitest";
import { payloadKey } from "#server/payloadIdentity.ts";

for (const { label, left, right } of [
	{ label: "separator boundaries", left: { first: "a:b", second: "c" }, right: { first: "a", second: "b:c" } },
	{ label: "strings from numbers", left: { first: "42", second: true }, right: { first: 42, second: true } },
	{ label: "null from strings", left: { first: null, second: true }, right: { first: "null", second: true } },
	{ label: "null from infinite numbers", left: { first: null, second: true }, right: { first: Number.POSITIVE_INFINITY, second: true } },
] as const) {
	it(`distinguishes ${label} in identity parts`, () => {
		expect(payloadKey(["first", "second"], left)).not.toBe(payloadKey(["first", "second"], right));
	});
}

it("empty parts give all payloads the same queue-wide key", () => {
	expect(payloadKey([], { id: 42 })).toBe(payloadKey([], { id: 99 }));
});
