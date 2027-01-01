import { DateTime, Option, Schema } from "effect";
import { expect, it } from "vitest";
import { accountDays, clockOfMoment, momentOfClock } from "#accountDays.ts";
import { Day } from "#day.ts";

function utc(text: string) {
	return DateTime.toUtc(DateTime.makeUnsafe(text));
}

const BERLIN = { dayStart: "00:00", pastZones: [], timezone: "Europe/Berlin" } as const;
// They flew from Berlin to Los Angeles and changed the zone at 13:00 there.
const FLOWN = {
	dayStart: "00:00",
	pastZones: [{ until: utc("2026-11-10T21:00:00Z"), zone: "Europe/Berlin" }],
	timezone: "America/Los_Angeles",
} as const;

it("reads what a person types on the clock that they had at that moment, and shows it the same way again", () => {
	const typed = [
		{ account: BERLIN, date: "2026-07-01", moment: "2026-07-01T07:30:00Z", time: "09:30" },
		{ account: BERLIN, date: "2026-12-01", moment: "2026-12-01T08:30:00Z", time: "09:30" },
		{ account: FLOWN, date: "2026-11-10", moment: "2026-11-10T11:00:00Z", time: "12:00" },
		{ account: FLOWN, date: "2026-11-10", moment: "2026-11-11T03:00:00Z", time: "19:00" },
	];
	for (const { account, date, moment, time } of typed) {
		expect(momentOfClock(account, { date, time })).toStrictEqual(Option.some(utc(moment)));
		expect(clockOfMoment(account, utc(moment))).toStrictEqual({ date, time });
	}
});

it("has no moment for an hour that the clocks leave out or show twice, nor for an empty input", () => {
	expect(momentOfClock(BERLIN, { date: "2026-03-29", time: "02:30" })).toStrictEqual(Option.none());
	expect(momentOfClock(BERLIN, { date: "2026-10-25", time: "02:30" })).toStrictEqual(Option.none());
	expect(momentOfClock(BERLIN, { date: "", time: "" })).toStrictEqual(Option.none());
});

it("keeps a moment that is left as it was shown, with its seconds and in an hour that is there twice", () => {
	for (const shown of [utc("2026-07-01T07:30:42Z"), utc("2026-10-25T01:30:00Z")]) {
		expect(momentOfClock(BERLIN, clockOfMoment(BERLIN, shown), shown)).toStrictEqual(Option.some(shown));
	}
});

it("corrects lunch by five minutes on the day of a flight west, where the clock shows that time a second time", () => {
	const lunch = utc("2026-11-10T14:00:00Z");
	expect(clockOfMoment(FLOWN, lunch)).toStrictEqual({ date: "2026-11-10", time: "15:00" });
	expect(momentOfClock(FLOWN, { date: "2026-11-10", time: "15:05" }, lunch)).toStrictEqual(Option.some(utc("2026-11-10T14:05:00Z")));
	expect(momentOfClock(FLOWN, { date: "2026-11-11", time: "15:05" }, lunch)).toStrictEqual(Option.some(utc("2026-11-11T23:05:00Z")));
});

it("keeps every finished day of a journey in the zone where it was spent, however many zones came after", () => {
	const journey = {
		dayStart: "00:00",
		pastZones: [
			{ until: utc("2026-11-05T12:00:00Z"), zone: "Europe/Berlin" },
			{ until: utc("2026-11-10T12:00:00Z"), zone: "Asia/Bangkok" },
		],
		timezone: "America/Los_Angeles",
	} as const;
	const { boundsOfDay } = accountDays(journey);
	expect(["2026-11-05", "2026-11-06", "2026-11-10", "2026-11-11"].map((day) => boundsOfDay(Day.make(day)).start)).toStrictEqual(
		["2026-11-04T23:00:00Z", "2026-11-05T17:00:00Z", "2026-11-09T17:00:00Z", "2026-11-11T08:00:00Z"].map(utc),
	);
});

it("starts a day at its first midnight where the clocks go back from one to midnight, so half past midnight is never yesterday", () => {
	const { dayOfMoment } = accountDays({ dayStart: "00:00", pastZones: [], timezone: "America/Havana" });
	expect(["2026-11-01T03:59:00Z", "2026-11-01T04:30:00Z", "2026-11-01T05:30:00Z"].map((text) => dayOfMoment(utc(text)))).toStrictEqual([
		"2026-10-31",
		"2026-11-01",
		"2026-11-01",
	]);
});

it("counts the days of a place by its own zone", () => {
	const studio = Schema.decodeUnknownSync(Schema.TimeZoneNamedFromString)("Asia/Tokyo");
	const moment = utc("2026-11-04T16:00:00Z");
	expect(accountDays(studio).dayOfMoment(moment)).toBe("2026-11-05");
	expect(clockOfMoment(studio, moment)).toStrictEqual({ date: "2026-11-05", time: "01:00" });
	expect(momentOfClock(studio, { date: "2026-11-05", time: "01:00" })).toStrictEqual(Option.some(moment));
});
