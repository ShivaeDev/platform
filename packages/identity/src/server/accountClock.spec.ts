import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bobInTokyo, dayStartsAt, midnight, newYork, preferences } from "#test/account-preferences/story.ts";

preferences.it("in an app that sets no day start, alice's day starts at her local midnight", [newYork, midnight], function* ({ clockAt, day }) {
	yield* clockAt("2026-03-08T07:30:00Z");

	expect(yield* day()).toBe("2026-03-08");
});

preferences.it("alice's next clock request uses her edited timezone", [newYork], function* ({ clockAt, day, set }) {
	yield* clockAt("2026-03-08T08:00:00Z");
	expect(yield* day()).toBe("2026-03-08");

	yield* set({ locale: "en-US", timezone: "America/Los_Angeles", units: "imperial" });

	expect(yield* day()).toBe("2026-03-07");
});

preferences.it("bob's day without saved preferences starts at 04:00 UTC", [newYork], function* ({ backgroundDay }) {
	expect(yield* backgroundDay("bob", "2026-03-09T05:00:00Z")).toBe("2026-03-09");
});

preferences.it(
	"alice in New York and bob in Tokyo each have their own day in one request, in a report that declares no subject and in a program outside any request",
	[newYork, bobInTokyo],
	function* ({ backgroundDay, days, reportDay }) {
		yield* outcomes([
			["alice's request for both", () => days("2026-03-09T07:30:00Z"), { alice: "2026-03-08", bob: "2026-03-09" }],
			["the report on bob", () => reportDay("bob", "2026-03-09T20:00:00Z"), "2026-03-10"],
			["the program on bob", () => backgroundDay("bob", "2026-03-09T20:00:00Z"), "2026-03-10"],
		]);
	},
);

preferences.it(
	"a day that starts at 02:30 begins at 03:30 when the spring change skips that time",
	[newYork, dayStartsAt(150)],
	function* ({ clockDays, range, recorded, sqlDays }) {
		const around = { "2026-03-08T07:15:00.000Z": "2026-03-07", "2026-03-08T07:30:00.000Z": "2026-03-08" };
		yield* recorded(Object.keys(around));

		yield* outcomes([
			["days from logicalDay", () => clockDays(Object.keys(around)), around],
			["days grouped in PostgreSQL", () => sqlDays({ from: "2026-03-07", to: "2026-03-08" }), around],
			["day range", () => range("2026-03-08"), { end: "2026-03-09T06:30:00.000Z", start: "2026-03-08T07:30:00.000Z" }],
		]);
	},
);

preferences.it(
	"a day that starts at 01:30 begins at the first of the two when the autumn change repeats that time",
	[newYork, dayStartsAt(90)],
	function* ({ clockDays, range }) {
		const around = {
			"2026-11-01T05:15:00.000Z": "2026-10-31",
			"2026-11-01T05:30:00.000Z": "2026-11-01",
			"2026-11-01T06:15:00.000Z": "2026-11-01",
		};

		yield* outcomes([
			["days from logicalDay", () => clockDays(Object.keys(around)), around],
			["day range", () => range("2026-11-01"), { end: "2026-11-02T06:30:00.000Z", start: "2026-11-01T05:30:00.000Z" }],
		]);
	},
);
