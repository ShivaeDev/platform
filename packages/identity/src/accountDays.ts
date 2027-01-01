import { DateTime, Option, Schema } from "effect";
import { addDays, Day } from "#day.ts";

export const TimeOfDay = Schema.TemplateLiteral([Schema.Number, ":", Schema.Number]).check(
	Schema.isPattern(/^(?:[01]\d|2[0-3]):[0-5]\d$/u, { expected: "a time such as 04:00" }),
);
export type TimeOfDay = typeof TimeOfDay.Type;

export const PastZone = Schema.Struct({ until: Schema.DateTimeUtc, zone: Schema.String });

export interface AccountZones {
	readonly dayStart: TimeOfDay;
	readonly pastZones: readonly (typeof PastZone.Type)[];
	readonly timezone: string;
}

export type TimeZoneNamedOrAccountZones = DateTime.TimeZone.Named | AccountZones;

function personZones(zones: TimeZoneNamedOrAccountZones): AccountZones {
	return DateTime.isTimeZone(zones) ? { dayStart: "00:00", pastZones: [], timezone: zones.id } : zones;
}

const UTC = DateTime.zoneMakeOffset(0);

function zoneNamed(zone: string) {
	return Option.getOrElse(DateTime.zoneMakeNamed(zone), () => UTC);
}

function startIn(zone: string, day: Day, dayStart: TimeOfDay) {
	return DateTime.toUtc(Option.getOrThrow(DateTime.makeZoned(`${day}T${dayStart}`, { adjustForTimeZone: true, timeZone: zoneNamed(zone) })));
}

function dayIn(zone: string, moment: DateTime.Utc, dayStart: TimeOfDay) {
	const day = Day.make(DateTime.formatIsoDate(DateTime.setZone(moment, zoneNamed(zone))));
	return DateTime.isLessThan(moment, startIn(zone, day, dayStart)) ? addDays(day, -1) : day;
}

// The day of a change stays in the old zone, so a zone that was left again before that day was over never had a day.
function zonesWithDays(pastZones: AccountZones["pastZones"], dayStart: TimeOfDay) {
	const zones: { readonly lastDay: Day; readonly zone: string }[] = [];
	for (const { until, zone } of pastZones) {
		const before = zones.at(-1);
		if (before === undefined || dayIn(before.zone, until, dayStart) > before.lastDay) {
			zones.push({ lastDay: dayIn(zone, until, dayStart), zone });
		}
	}
	return zones;
}

export function zoneOfMoment(zones: TimeZoneNamedOrAccountZones, moment: DateTime.Utc) {
	const { pastZones, timezone } = personZones(zones);
	return pastZones.find(({ until }) => DateTime.isLessThan(moment, until))?.zone ?? timezone;
}

export interface ClockText {
	readonly date: Day;
	readonly time: string;
}

export function clockOfMoment(account: TimeZoneNamedOrAccountZones, moment: DateTime.Utc): ClockText {
	const text = DateTime.formatIsoOffset(DateTime.setZone(moment, zoneNamed(zoneOfMoment(account, moment))));
	return { date: Day.make(text.slice(0, 10)), time: text.slice(11, 16) };
}

// An input shows no seconds, so a moment that is left as it was `shown` stays the same moment.
export function momentOfClock(
	zones: TimeZoneNamedOrAccountZones,
	{ date, time }: { readonly date: string; readonly time: string },
	shown?: DateTime.Utc,
): Option.Option<DateTime.Utc> {
	const account = personZones(zones);
	const before = shown && clockOfMoment(account, shown);
	if (before?.date === date && before.time === time) {
		return Option.fromUndefinedOr(shown);
	}
	function read(timeZone: string, disambiguation: DateTime.Disambiguation) {
		return DateTime.makeZoned(`${date}T${time}`, { adjustForTimeZone: true, disambiguation, timeZone }).pipe(Option.map(DateTime.toUtc));
	}
	const inZoneOfShown = Option.fromUndefinedOr(shown).pipe(
		Option.map((moment) => zoneOfMoment(account, moment)),
		Option.flatMap((own) => Option.filter(read(own, "reject"), (moment) => zoneOfMoment(account, moment) === own)),
	);
	const zone = account.pastZones.reduceRight(
		(newer, { until, zone: older }) => (Option.exists(read(newer, "compatible"), DateTime.isLessThan(until)) ? older : newer),
		account.timezone,
	);
	return Option.orElse(inZoneOfShown, () => read(zone, "reject"));
}

export function accountDays(zones: TimeZoneNamedOrAccountZones) {
	const { dayStart, pastZones, timezone } = personZones(zones);
	const past = zonesWithDays(pastZones, dayStart);
	const starts = new Map<Day, DateTime.Utc>();
	function startOfDay(day: Day) {
		const start = starts.get(day) ?? startIn(past.find(({ lastDay }) => day <= lastDay)?.zone ?? timezone, day, dayStart);
		starts.set(day, start);
		return start;
	}
	return {
		boundsOfDay: (day: Day) => ({ end: startOfDay(addDays(day, 1)), start: startOfDay(day) }),
		dayOfMoment: (moment: DateTime.Utc) => {
			let day = addDays(Day.make(DateTime.formatIsoDateUtc(moment)), 1);
			while (DateTime.isLessThan(moment, startOfDay(day))) {
				day = addDays(day, -1);
			}
			return day;
		},
	};
}
