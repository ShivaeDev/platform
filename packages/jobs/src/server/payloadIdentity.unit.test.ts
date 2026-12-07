import { DateTime } from "effect";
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

const instant = Date.UTC(2026, 2, 1, 9, 30);

it("a DateTime part contributes its instant in ISO 8601 UTC", () => {
	expect(payloadKey(["turnedOnAt"], { turnedOnAt: DateTime.makeUnsafe(instant) })).toBe('[["turnedOnAt","DateTime","2026-03-01T09:30:00.000Z"]]');
});

for (const { label, same } of [
	{ label: "an ISO string with an offset", same: DateTime.makeUnsafe("2026-03-01T10:30:00+01:00") },
	{ label: "a zoned DateTime in another zone", same: DateTime.makeZonedUnsafe(instant, { timeZone: "Europe/Berlin" }) },
	{ label: "a zoned DateTime at a fixed offset", same: DateTime.makeZonedUnsafe(instant, { timeZone: -300 }) },
] as const) {
	it(`a DateTime part built from ${label} gives the same key for the same instant`, () => {
		expect(payloadKey(["turnedOnAt"], { turnedOnAt: same })).toBe(payloadKey(["turnedOnAt"], { turnedOnAt: DateTime.makeUnsafe(instant) }));
	});
}

it("distinguishes a DateTime part from its ISO string", () => {
	expect(payloadKey(["at"], { at: DateTime.makeUnsafe(instant) })).not.toBe(payloadKey(["at"], { at: "2026-03-01T09:30:00.000Z" }));
});

it("distinguishes DateTime parts one millisecond apart", () => {
	expect(payloadKey(["at"], { at: DateTime.makeUnsafe(instant) })).not.toBe(payloadKey(["at"], { at: DateTime.makeUnsafe(instant + 1) }));
});
