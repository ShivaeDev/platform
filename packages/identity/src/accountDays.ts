import { DateTime, Option, Schema } from "effect";

export const PastZone = Schema.Struct({ until: Schema.DateTimeUtc, zone: Schema.String });

export interface AccountZones {
	readonly pastZones: readonly (typeof PastZone.Type)[];
	readonly timezone: string;
}

const EPOCH = DateTime.fromEpochSeconds(0);
const UTC = DateTime.zoneMakeOffset(0);

function partsOf(day: string) {
	const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
	return { day: date, month, year };
}

function shifted(day: string, days: number) {
	return DateTime.formatIsoDateUtc(DateTime.add(DateTime.setPartsUtc(EPOCH, partsOf(day)), { days }));
}

function inZone(moment: DateTime.Utc, zone: string) {
	return DateTime.setZone(
		moment,
		Option.getOrElse(DateTime.zoneMakeNamed(zone), () => UTC),
	);
}

function startIn(zone: string, day: string, dayStart: number) {
	const midnight = DateTime.setParts(inZone(EPOCH, zone), { ...partsOf(day), hour: 0, millisecond: 0, minute: 0, second: 0 });
	return DateTime.toUtc(DateTime.setParts(midnight, { hour: Math.floor(dayStart / 60), minute: dayStart % 60 }));
}

function dayIn(zone: string, moment: DateTime.Utc, dayStart: number) {
	const day = DateTime.formatIsoDate(inZone(moment, zone));
	return DateTime.isLessThan(moment, startIn(zone, day, dayStart)) ? shifted(day, -1) : day;
}

// The day of a change stays in the old zone, so a zone that was left again before that day was over never had a day.
function zonesWithDays(pastZones: AccountZones["pastZones"], dayStart: number) {
	const zones: { readonly lastDay: string; readonly zone: string }[] = [];
	for (const { until, zone } of pastZones) {
		const before = zones.at(-1);
		if (before === undefined || dayIn(before.zone, until, dayStart) > before.lastDay) {
			zones.push({ lastDay: dayIn(zone, until, dayStart), zone });
		}
	}
	return zones;
}

export function zoneOfMoment({ pastZones, timezone }: AccountZones, moment: DateTime.Utc) {
	return pastZones.find(({ until }) => DateTime.isLessThan(moment, until))?.zone ?? timezone;
}

export interface ClockText {
	readonly date: string;
	readonly time: string;
}

export function clockOfMoment(account: AccountZones, moment: DateTime.Utc): ClockText {
	const text = DateTime.formatIsoOffset(inZone(moment, zoneOfMoment(account, moment)));
	return { date: text.slice(0, 10), time: text.slice(11, 16) };
}

// An input shows no seconds, so a moment that is left as it was `shown` stays the same moment.
export function momentOfClock(account: AccountZones, { date, time }: ClockText, shown?: DateTime.Utc): Option.Option<DateTime.Utc> {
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

export function accountDays({ pastZones, timezone }: AccountZones, dayStart: number) {
	const past = zonesWithDays(pastZones, dayStart);
	function zoneOfDay(day: string) {
		return past.find(({ lastDay }) => day <= lastDay)?.zone ?? timezone;
	}
	function startOfDay(day: string) {
		return startIn(zoneOfDay(day), day, dayStart);
	}
	return {
		boundsOfDay: (day: string) => ({ end: startOfDay(shifted(day, 1)), start: startOfDay(day) }),
		dayOfMoment: (moment: DateTime.Utc) => {
			let day = shifted(DateTime.formatIsoDateUtc(moment), 1);
			while (DateTime.isLessThan(moment, startOfDay(day))) {
				day = shifted(day, -1);
			}
			return day;
		},
		zoneOfDay,
	};
}
