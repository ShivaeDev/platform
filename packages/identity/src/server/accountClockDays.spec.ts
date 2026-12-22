import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { newYork, preferences } from "#test/account-preferences/story.ts";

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

preferences.it(
	"alice's days start at 04:00 through both DST changes, and PostgreSQL puts her events in the same days as logicalDay",
	[newYork],
	function* ({ clockDays, range, recorded, sqlDays, windowBounds }) {
		const expected = { ...springForward, ...fallBack };
		const instants = Object.keys(expected);
		yield* recorded(instants);

		yield* outcomes([
			["days grouped in PostgreSQL", () => sqlDays({ from: "2026-03-06", to: "2026-11-02" }), expected],
			["days from logicalDay", () => clockDays(instants), expected],
			[
				"window over the 23-hour day",
				() => windowBounds({ from: "2026-03-07", to: "2026-03-08" }),
				{
					days: ["2026-03-07 2026-03-07T09:00:00.000Z 2026-03-08T08:00:00.000Z", "2026-03-08 2026-03-08T08:00:00.000Z 2026-03-09T08:00:00.000Z"],
					end: "2026-03-09T08:00:00.000Z",
					start: "2026-03-07T09:00:00.000Z",
				},
			],
			["the 25-hour day", () => range("2026-10-31"), { end: "2026-11-01T09:00:00.000Z", start: "2026-10-31T08:00:00.000Z" }],
		]);
	},
);

preferences.it("a trend window counts every logical day, with 0 for days without events", [newYork], function* ({ dailyCounts, recorded }) {
	yield* recorded(Object.keys(springForward));

	expect(yield* dailyCounts({ from: "2026-03-06", to: "2026-03-09" })).toStrictEqual([
		"2026-03-06: 1",
		"2026-03-07: 4",
		"2026-03-08: 1",
		"2026-03-09: 0",
	]);
});

preferences.it("a window that runs backwards or spans more than 366 days is refused with DayWindowLimit", [newYork], function* ({ windowRefusal }) {
	yield* outcomes([
		[
			"backwards",
			() => windowRefusal({ from: "2026-03-09", to: "2026-03-08" }),
			"DayWindowLimit: A logical-day window runs forward from its first day and spans at most 366 days; 2026-03-09 to 2026-03-08 does not",
		],
		[
			"ten years",
			() => windowRefusal({ from: "2026-01-01", to: "2036-01-01" }),
			"DayWindowLimit: A logical-day window runs forward from its first day and spans at most 366 days; 2026-01-01 to 2036-01-01 does not",
		],
	]);
});
