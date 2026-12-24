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

export function accountDays({ pastZones, timezone }: AccountZones, dayStart: number) {
	const past = zonesWithDays(pastZones, dayStart);
	function zoneOfDay(day: string) {
		return past.find(({ lastDay }) => day <= lastDay)?.zone ?? timezone;
	}
	function startOfDay(day: string) {
		const start = startIn(zoneOfDay(day), day, dayStart);
		const before = shifted(day, -1);
		// More than a day to the east this would start before the day of the change did, and cut into a finished day.
		return past.some(({ lastDay }) => lastDay === before) ? DateTime.max(start, startIn(zoneOfDay(before), before, dayStart)) : start;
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
