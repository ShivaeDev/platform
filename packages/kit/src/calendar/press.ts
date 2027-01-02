import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { isMine } from "#calendar/isMine.ts";
import { type Span, spanOf, takenIn } from "#calendar/span.ts";

// What the last press did. `First` waits for the last day. `taken` is somebody else's day that stood in the way of a longer span.
export const Pressed = UiSchema.TaggedEnum({
	First: { day: Schema.String, taken: Schema.NullOr(Schema.String) },
	Nothing: {},
	Stopped: { taken: Schema.String },
});
export type Pressed = typeof Pressed.Type;

interface Calendar {
	readonly min: string | undefined;
	readonly own: readonly Span[];
	readonly several: boolean;
	readonly taken: readonly Span[];
	readonly value: Span | null;
}

export type Standing = ReturnType<typeof standing>;

// From which day the next press makes a span. The page may have put other days in the place of what was pressed, by a save or an answer of the
// server, so a first day counts only while it still stands there. Own days that have begun keep their first day.
export function standing(pressed: Pressed, { min, own, several, taken, value }: Calendar) {
	const isOwn = own.some(({ from }) => from === value?.from);
	const isOver = value !== null && min !== undefined && value.from < min;
	const begun = several && isOwn && isOver;
	const first = pressed._tag === "First" && value?.from === pressed.day && value.to === pressed.day && !isOver ? pressed.day : null;
	return {
		begun,
		gone: isOver && !isOwn,
		start: begun ? value.from : first,
		taken: taken.filter((each) => !own.some((mine) => isMine(each, mine, min))),
	};
}

export function press(pressed: Pressed, day: string, calendar: Calendar): { readonly days: Span | null; readonly pressed: Pressed } {
	const { begun, start, taken } = standing(pressed, calendar);
	const days = spanOf(start ?? day, day);
	const inTheWay = takenIn(taken, days) ?? null;
	if (begun) {
		return inTheWay === null ? { days, pressed: Pressed.Nothing() } : { days: null, pressed: Pressed.Stopped({ taken: inTheWay }) };
	}
	return calendar.several && (start === null || inTheWay !== null)
		? { days: spanOf(day, day), pressed: Pressed.First({ day, taken: inTheWay }) }
		: { days, pressed: Pressed.Nothing() };
}

export function reach({ start, taken }: Standing, day: string | null) {
	const days = start === null || day === null ? null : spanOf(start, day);
	return days !== null && takenIn(taken, days) === undefined ? days : null;
}
