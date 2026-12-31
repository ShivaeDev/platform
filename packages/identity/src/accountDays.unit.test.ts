import { DateTime, Option } from "effect";
import { expect, it } from "vitest";
import { accountDays, clockOfMoment, momentOfClock } from "#accountDays.ts";
import { Day } from "#day.ts";

function utc(text: string) {
	return DateTime.toUtc(DateTime.makeUnsafe(text));
}

const BERLIN = { dayStart: "00:00", pastZones: [], timezone: "Europe/Berlin" } as const;
// They flew from Berlin to Los Angeles and changed the zone at 13:00 there.
const FLOWN = { pastZones: [{ until: utc("2026-11-10T21:00:00Z"), zone: "Europe/Berlin" }], timezone: "America/Los_Angeles" };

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

it("keeps every finished day of a journey in the zone where it was spent, however many zones came after", () => {
	const journey = {
		dayStart: "00:00",
		pastZones: [
			{ until: utc("2026-11-05T12:00:00Z"), zone: "Europe/Berlin" },
			{ until: utc("2026-11-10T12:00:00Z"), zone: "Asia/Bangkok" },
		],
		timezone: "America/Los_Angeles",
	} as const;
	const { zoneOfDay } = accountDays(journey);
	expect(["2026-11-05", "2026-11-06", "2026-11-10", "2026-11-11"].map((day) => zoneOfDay(Day.make(day)))).toStrictEqual([
		"Europe/Berlin",
		"Asia/Bangkok",
		"Asia/Bangkok",
		"America/Los_Angeles",
	]);
});
