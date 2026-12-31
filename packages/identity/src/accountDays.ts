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

type Zones = Omit<AccountZones, "dayStart">;

const EPOCH = DateTime.fromEpochSeconds(0);
const UTC = DateTime.zoneMakeOffset(0);

function partsOf(day: Day) {
	const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
	return { day: date, month, year };
}

function inZone(moment: DateTime.Utc, zone: string) {
	return DateTime.setZone(
		moment,
		Option.getOrElse(DateTime.zoneMakeNamed(zone), () => UTC),
	);
}

function startIn(zone: string, day: Day, dayStart: TimeOfDay) {
	const [hour = 0, minute = 0] = dayStart.split(":").map(Number);
	const midnight = DateTime.setParts(inZone(EPOCH, zone), { ...partsOf(day), hour: 0, millisecond: 0, minute: 0, second: 0 });
	return DateTime.toUtc(DateTime.setParts(midnight, { hour, minute }));
}

function dayIn(zone: string, moment: DateTime.Utc, dayStart: TimeOfDay) {
	const day = Day.make(DateTime.formatIsoDate(inZone(moment, zone)));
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

export function zoneOfMoment({ pastZones, timezone }: Zones, moment: DateTime.Utc) {
	return pastZones.find(({ until }) => DateTime.isLessThan(moment, until))?.zone ?? timezone;
}

export interface ClockText {
	readonly date: string;
	readonly time: string;
}

export function clockOfMoment(account: Zones, moment: DateTime.Utc): ClockText {
	const text = DateTime.formatIsoOffset(inZone(moment, zoneOfMoment(account, moment)));
	return { date: text.slice(0, 10), time: text.slice(11, 16) };
}

// An input shows no seconds, so a moment that is left as it was `shown` stays the same moment.
export function momentOfClock(account: Zones, { date, time }: ClockText, shown?: DateTime.Utc): Option.Option<DateTime.Utc> {
	const before = shown && clockOfMoment(account, shown);
	if (before?.date === date && before.time === time) {
		return Option.fromUndefinedOr(shown);
	}
	function read(timeZone: string, disambiguation: DateTime.Disambiguation) {
		return DateTime.makeZoned(`${date}T${time}`, { adjustForTimeZone: true, disambiguation, timeZone }).pipe(Option.map(DateTime.toUtc));
	}
	const zone = account.pastZones.reduceRight(
		(newer, { until, zone: older }) => (Option.exists(read(newer, "compatible"), DateTime.isLessThan(until)) ? older : newer),
		account.timezone,
	);
	return read(zone, "reject");
}

export function accountDays({ dayStart, pastZones, timezone }: AccountZones) {
	const past = zonesWithDays(pastZones, dayStart);
	function zoneOfDay(day: Day) {
		return past.find(({ lastDay }) => day <= lastDay)?.zone ?? timezone;
	}
	function startOfDay(day: Day) {
		return startIn(zoneOfDay(day), day, dayStart);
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
		zoneOfDay,
	};
}
