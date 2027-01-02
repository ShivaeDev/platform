import { Array, DateTime, Option } from "effect";
import { beganAt, type Draft, storedDraft } from "#ui/drafts/stored.ts";
import type { Values } from "#ui/schema/Plan.ts";

const DAYS_KEPT = 7;

function dayHere(at: number, before = 0): string {
	const moment = DateTime.makeZoned(at, { timeZone: DateTime.zoneMakeLocal() });
	return Option.match(moment, { onNone: () => "", onSome: (found) => DateTime.formatIsoDate(DateTime.subtract(found, { days: before })) });
}

export interface EarlierDay {
	readonly day: string;
	readonly days: Values;
	readonly name: string;
}

// The names under which a new entry, for which the page suggests today and the form asks for the day, kept its text on the days before. The
// latest comes first.
export function earlierDays(nameOn: (today: string, day: string) => Omit<EarlierDay, "day"> | undefined, now: number): readonly EarlierDay[] {
	const today = dayHere(now);
	return Array.makeBy(DAYS_KEPT, (before) => dayHere(now, before + 1)).flatMap((day) => {
		const found = nameOn(today, day);
		return found === undefined ? [] : [{ ...found, day }];
	});
}

// The entry keeps the day that stood beside it, so it is not added for another one unnoticed. Text that was typed on another day than the one it
// is for belongs to that day, which somebody had gone to.
export function draftOfEarlierDay(raw: string | null, { day, days }: EarlierDay): Draft | undefined {
	const at = beganAt(raw);
	if (at === undefined || dayHere(at) !== day) {
		return;
	}
	const { byHand, start, typed } = storedDraft(raw);
	return { byHand: [...new Set([...byHand, ...Object.keys(days)])], start, typed: { ...days, ...typed }, typedOver: {} };
}
