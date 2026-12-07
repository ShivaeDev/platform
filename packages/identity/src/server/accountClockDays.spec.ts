import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { dayStartsAt, newYork, preferences } from "#test/account-preferences/story.ts";

const springForward = {
	"2026-03-07T08:59:59.999Z": "2026-03-06",
	"2026-03-07T09:00:00.000Z": "2026-03-07",
	"2026-03-08T06:59:59.999Z": "2026-03-07",
	"2026-03-08T07:00:00.000Z": "2026-03-07",
	"2026-03-08T07:59:59.999Z": "2026-03-07",
	"2026-03-08T08:00:00.000Z": "2026-03-08",
};

const fallBack = {
	"2026-10-31T07:59:59.999Z": "2026-10-30",
	"2026-10-31T08:00:00.000Z": "2026-10-31",
	"2026-11-01T05:30:00.000Z": "2026-10-31",
	"2026-11-01T06:30:00.000Z": "2026-10-31",
	"2026-11-01T08:59:59.999Z": "2026-10-31",
	"2026-11-01T09:00:00.000Z": "2026-11-01",
};

const springGap = {
	"2026-03-08T07:00:00.000Z": "2026-03-07",
	"2026-03-08T07:29:59.999Z": "2026-03-07",
	"2026-03-08T07:30:00.000Z": "2026-03-08",
};

for (const [change, start, expected, range] of [
	["the spring DST change", "04:00", springForward, { from: "2026-03-06", to: "2026-03-09" }],
	["the autumn DST change", "04:00", fallBack, { from: "2026-10-30", to: "2026-11-02" }],
	["a 02:30 day start inside the spring gap", "02:30", springGap, { from: "2026-03-07", to: "2026-03-08" }],
] as const) {
	preferences.it(
		`PostgreSQL groups alice's events by the same ${start} logical day as logicalDay around ${change}`,
		start === "02:30" ? [newYork, dayStartsAt(150)] : [newYork],
		function* ({ clockDays, recorded, sqlDays }) {
			const instants = Object.keys(expected);
			yield* recorded(instants);

			yield* outcomes([
				["days grouped in PostgreSQL", () => sqlDays(range), expected],
				["days from logicalDay", () => clockDays(instants), expected],
			]);
		},
	);
}

preferences.it(
	"a trend window over the spring DST change counts every logical day, with 0 for days without events",
	[newYork],
	function* ({ dailyCounts, recorded }) {
		expect(yield* dailyCounts({ from: "2026-03-06", to: "2026-03-09" })).toStrictEqual([
			"2026-03-06: 0",
			"2026-03-07: 0",
			"2026-03-08: 0",
			"2026-03-09: 0",
		]);

		yield* recorded(Object.keys(springForward));

		expect(yield* dailyCounts({ from: "2026-03-06", to: "2026-03-09" })).toStrictEqual([
			"2026-03-06: 1",
			"2026-03-07: 4",
			"2026-03-08: 1",
			"2026-03-09: 0",
		]);
	},
);

preferences.it(
	"alice's 04:00 window across the spring DST change has a 23-hour day and bounds from its first start to its last end",
	[newYork],
	function* ({ windowBounds }) {
		expect(yield* windowBounds({ from: "2026-03-07", to: "2026-03-08" })).toStrictEqual({
			days: ["2026-03-07 2026-03-07T09:00:00.000Z 2026-03-08T08:00:00.000Z", "2026-03-08 2026-03-08T08:00:00.000Z 2026-03-09T08:00:00.000Z"],
			end: "2026-03-09T08:00:00.000Z",
			start: "2026-03-07T09:00:00.000Z",
		});
	},
);

preferences.it(
	"a window accepts 366 days and refuses an inverted or longer range with DayWindowLimit",
	[newYork],
	function* ({ windowBounds, windowRefusal }) {
		yield* outcomes([
			["days in a 366-day window", () => Effect.map(windowBounds({ from: "2026-01-01", to: "2027-01-01" }), ({ days }) => days.length), 366],
			[
				"an inverted range",
				() => windowRefusal({ from: "2026-03-09", to: "2026-03-08" }),
				"DayWindowLimit: A logical-day window runs forward from its first day and spans at most 366 days; 2026-03-09 to 2026-03-08 does not",
			],
			[
				"a 367-day range",
				() => windowRefusal({ from: "2026-01-01", to: "2027-01-02" }),
				"DayWindowLimit: A logical-day window runs forward from its first day and spans at most 366 days; 2026-01-01 to 2027-01-02 does not",
			],
		]);
	},
);
