import { expect } from "vitest";
import { runtimeDates, runtimeDefaults } from "#test/runtimeDates.ts";

const SIGNED_UP = "2026-10-20T12:34:56.789Z";

for (const [locale, timeZone, expected] of [
	["de-DE", "Asia/Tokyo", "20.10.2026, 21:34:56 GMT+9"],
	["ja-JP", "Europe/Berlin", "2026/10/20 14:34:56 GMT+2"],
	["en-GB", "Europe/Berlin", "20 Oct 2026, 14:34:56 CEST"],
] as const) {
	runtimeDates.it(
		`a runtime whose own locale and time zone are ${locale} and ${timeZone} writes 12:34:56 UTC on 20 October 2026 as ${expected}`,
		[runtimeDefaults(locale, timeZone)],
		function* ({ written }) {
			expect(yield* written(SIGNED_UP)).toBe(expected);
		},
	);
}
