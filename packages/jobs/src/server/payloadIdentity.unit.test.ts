import { DateTime } from "effect";
import { expect, it } from "vitest";
import { payloadKey } from "#server/payloadIdentity.ts";

const instant = Date.UTC(2026, 2, 1, 9, 30);
const at = DateTime.makeUnsafe(instant);

for (const { label, left, right } of [
	{ label: "a separator in one part and in the next", left: ["a:b", "c"], right: ["a", "b:c"] },
	{ label: "a number and its text", left: ["42", true], right: [42, true] },
	{ label: "null and its text", left: [null, true], right: ["null", true] },
	{ label: "null and an infinite number", left: [null, true], right: [Number.POSITIVE_INFINITY, true] },
	{ label: "a DateTime and its ISO text", left: [at, true], right: ["2026-03-01T09:30:00.000Z", true] },
	{ label: "DateTimes one millisecond apart", left: [at, true], right: [DateTime.makeUnsafe(instant + 1), true] },
] as const) {
	it(`payloads differing in ${label} get different keys`, () => {
		const [leftKey, rightKey] = [left, right].map(([first, second]) => payloadKey(["first", "second"], { first, second }));

		expect(leftKey).not.toBe(rightKey);
	});
}

it("a DateTime contributes its instant, whatever offset or zone it was written with", () => {
	const written = [at, DateTime.makeUnsafe("2026-03-01T10:30:00+01:00"), DateTime.makeZonedUnsafe(instant, { timeZone: "Europe/Berlin" })];

	expect(written.map((turnedOnAt) => payloadKey(["turnedOnAt"], { turnedOnAt }))).toStrictEqual(
		written.map(() => '[["turnedOnAt","DateTime","2026-03-01T09:30:00.000Z"]]'),
	);
});

it("no parts give every payload the same queue-wide key", () => {
	expect(payloadKey([], { id: 42 })).toBe(payloadKey([], { id: 99 }));
});
