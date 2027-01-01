import type { Html } from "effect/ui/html";
import { LaterGrid } from "#adapters/LaterGrid.ts";
import { standsAs } from "#adapters/standsAs.ts";
import { trusted } from "#adapters/trusted.ts";
import type { Day, Days } from "#calendar/Day.ts";
import { heldPlace } from "#calendar/heldPlace.ts";
import type { FieldOptions } from "#Field.ts";
import { Group } from "#Group.ts";
import { nameOf } from "#naming/nameOf.ts";
import type { Fits } from "#needs.ts";
import { aboutPick } from "#pressing/aboutPick.ts";

type WantsToday = "the person's Day, which a query answers with AccountClock.today";
type WantsTaken = "a list of Day or Days: rows.map(({ days }) => days), and Days.make({ from, to }) for days that are no Days yet";

export type SaysToday = "Add { today } after the label: the person's Day, which a query answers with AccountClock.today";

type Taken = readonly (Day | Days)[];

export interface CalendarOptions<TToday = Day, TTaken = Taken> {
	// The days that somebody has. With them nobody can pick a day that is over. Without them every day is free, also one that is over.
	readonly taken?: Fits<TTaken, Taken, WantsTaken>;
	readonly today: Fits<TToday, Day, WantsToday>;
}

interface Calendar<M> extends CalendarOptions, FieldOptions {
	readonly onPick: (days: Days) => M;
	// What this person has already, as far as the page knows. It is free for them, also where `taken` names it.
	readonly own?: readonly (Day | Days)[];
	readonly several: boolean;
	readonly value: Day | Days | null;
}

function asSpan(days: Day | Days): Days {
	return typeof days === "string" ? trusted<Days>({ from: days, to: days }) : days;
}

export function calendarField<M>(h: Html.H<M>, words: string, { onPick, own = [], several, taken, today, value, ...said }: Calendar<M>) {
	const name = nameOf(h, { about: aboutPick({ onPick }, [asSpan(today)]), kind: "days", said: "", words });
	return Group(h, words, { ...said, hasStatus: true }, ({ id }) =>
		standsAs(
			h,
			LaterGrid(h, {
				fallback: (result) => heldPlace(h, name, result),
				onEmit: { Picked: ({ days }) => onPick(trusted<Days>(days)) },
				props: {
					id,
					min: taken && today,
					own: own.map(asSpan),
					several,
					taken: (taken ?? []).map(asSpan),
					today,
					value: value && asSpan(value),
				},
			}),
			name,
		),
	);
}
