import type { Typed } from "#ui/sheet/cells/Typed.ts";
import { readClock } from "#ui/sheet/written/readClock.ts";
import { readDay } from "#ui/sheet/written/readDay.ts";
import type { Writing } from "#ui/sheet/written/Writing.ts";

// Google Forms and a server write the zone behind the time, and it goes before that of the column.
const ZONE = /(?<=\d(?:\.\d+)?(?:\s?[AP]M)?)\s?(?:Z|GMT|UTC|(?:GMT|UTC)?(?<sign>[-+])(?<hours>\d{1,2})(?::?(?<minutes>\d{2}))?)$/iu;
const CLOCK = /[\sT](?<time>\d{1,2}:\d{2})(?::\d{2})?(?<half>\s?[AP]M)?$/iu;

function zoneIn(text: string) {
	const found = /:\d{2}/u.test(text) ? ZONE.exec(text) : null;
	if (found === null) {
		return;
	}
	const { hours = "", minutes = "00", sign } = found.groups ?? {};
	return { length: found[0].length, name: sign === undefined ? "UTC" : `${sign}${hours.padStart(2, "0")}:${minutes}` };
}

export function readMoment(text: string, writing: Writing, zone: string): Typed {
	const own = zoneIn(text);
	const bare = text.slice(0, text.length - (own?.length ?? 0)).replace(/\.\d+$/u, "");
	const { half = "", time = "" } = CLOCK.exec(bare)?.groups ?? {};
	const day = readDay(bare, writing);
	if ("wrong" in day) {
		return day;
	}
	const clock = readClock(`${time}${half}`);
	return "wrong" in clock ? clock : { typed: { date: day.text, time: clock.text, zone: own?.name ?? zone } };
}
