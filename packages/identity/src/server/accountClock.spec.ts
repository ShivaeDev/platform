import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { dayStartsAt, livesIn } from "#test/app/preferenceTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

const EVERYONE = ["alice", "bob", "carol"] as const;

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

app.it(
	"alice in New York, bob in Tokyo and carol, who saved no timezone and lives by UTC, each change the day at their own midnight, and alice's day follows her when she moves",
	[signedIn("alice", "bob", "carol"), livesIn({ alice: "America/New_York", bob: "Asia/Tokyo" })],
	function* ({ daysOf, savesPreferences }) {
		yield* outcomes([
			["at 23:59 UTC", () => daysOf(EVERYONE, "2026-03-08T23:59:00Z"), { alice: "2026-03-08", bob: "2026-03-09", carol: "2026-03-08" }],
			["at 00:01 UTC", () => daysOf(EVERYONE, "2026-03-09T00:01:00Z"), { alice: "2026-03-08", bob: "2026-03-09", carol: "2026-03-09" }],
			["at midnight in New York", () => daysOf(EVERYONE, "2026-03-09T04:00:00Z"), { alice: "2026-03-09", bob: "2026-03-09", carol: "2026-03-09" }],
			["now", () => daysOf(["alice"]), { alice: "2026-11-04" }],
		]);

		yield* savesPreferences({ cookie: "alice" }, { locale: "en-US", timezone: "Pacific/Kiritimati", units: "metric" });

		yield* outcomes([["now, where it is already tomorrow", () => daysOf(["alice"]), { alice: "2026-11-05" }]]);
	},
);

app.it(
	"alice's day that starts at 02:30 begins at 03:30 when the spring change skips that time",
	[dayStartsAt("02:30"), signedIn("alice"), livesIn({ alice: "America/New_York" })],
	function* ({ dayRange, daysOfEvents, logicalDays, recordsEvents }) {
		const around = { "2026-03-08T07:15:00.000Z": "2026-03-07", "2026-03-08T07:30:00.000Z": "2026-03-08" };
		yield* recordsEvents(Object.keys(around));

		yield* outcomes([
			["days from logicalDay", () => logicalDays("alice", Object.keys(around)), around],
			["days grouped in PostgreSQL", () => daysOfEvents("alice", { from: "2026-03-07", to: "2026-03-08" }), around],
			["the day", () => dayRange("alice", "2026-03-08"), { end: "2026-03-09T06:30:00.000Z", start: "2026-03-08T07:30:00.000Z" }],
		]);
	},
);

app.it(
	"alice's day that starts at 01:30 begins at the first of the two when the autumn change repeats that time",
	[dayStartsAt("01:30"), signedIn("alice"), livesIn({ alice: "America/New_York" })],
	function* ({ dayRange, logicalDays }) {
		const around = {
			"2026-11-01T05:15:00.000Z": "2026-10-31",
			"2026-11-01T05:30:00.000Z": "2026-11-01",
			"2026-11-01T06:15:00.000Z": "2026-11-01",
		};

		yield* outcomes([
			["days from logicalDay", () => logicalDays("alice", Object.keys(around)), around],
			["the day", () => dayRange("alice", "2026-11-01"), { end: "2026-11-02T06:30:00.000Z", start: "2026-11-01T05:30:00.000Z" }],
		]);
	},
);

app.it(
	"alice's days start at 04:00 through both clock changes, PostgreSQL puts her events in the same days as logicalDay, and a trend counts 0 for a day without events",
	[dayStartsAt("04:00"), signedIn("alice"), livesIn({ alice: "America/New_York" })],
	function* ({ dailyCounts, dayRange, daysOfEvents, dayWindow, logicalDays, recordsEvents }) {
		const expected = { ...springForward, ...fallBack };
		const instants = Object.keys(expected);
		yield* recordsEvents(instants);

		yield* outcomes([
			["days grouped in PostgreSQL", () => daysOfEvents("alice", { from: "2026-03-06", to: "2026-11-02" }), expected],
			["days from logicalDay", () => logicalDays("alice", instants), expected],
			[
				"the window over the 23-hour day",
				() => dayWindow("alice", { from: "2026-03-07", to: "2026-03-08" }),
				{
					days: ["2026-03-07 2026-03-07T09:00:00.000Z 2026-03-08T08:00:00.000Z", "2026-03-08 2026-03-08T08:00:00.000Z 2026-03-09T08:00:00.000Z"],
					end: "2026-03-09T08:00:00.000Z",
					start: "2026-03-07T09:00:00.000Z",
				},
			],
			["the 25-hour day", () => dayRange("alice", "2026-10-31"), { end: "2026-11-01T09:00:00.000Z", start: "2026-10-31T08:00:00.000Z" }],
			[
				"the trend",
				() => dailyCounts("alice", { from: "2026-03-06", to: "2026-03-09" }),
				["2026-03-06: 1", "2026-03-07: 4", "2026-03-08: 1", "2026-03-09: 0"],
			],
		]);
	},
);

app.it("a window that runs backwards or spans more than 366 days is refused in words that name it", [signedIn("alice")], function* ({ dayWindow }) {
	yield* outcomes([
		[
			"backwards",
			() => dayWindow("alice", { from: "2026-03-09", to: "2026-03-08" }),
			"A logical-day window runs forward from its first day and spans at most 366 days; 2026-03-09 to 2026-03-08 does not",
		],
		[
			"ten years",
			() => dayWindow("alice", { from: "2026-01-01", to: "2036-01-01" }),
			"A logical-day window runs forward from its first day and spans at most 366 days; 2026-01-01 to 2036-01-01 does not",
		],
	]);
});
