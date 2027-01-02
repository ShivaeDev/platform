import type { Pressed, Standing } from "#calendar/press.ts";
import { type Span, takenIn } from "#calendar/span.ts";
import { whenOf } from "#calendar/whenOf.ts";

interface Now extends Standing {
	readonly pressed: Pressed;
	readonly several: boolean;
	readonly value: Span | null;
}

// What the calendar says below its days, which a screen reader tells after each press.
export function saying({ begun, gone, pressed, several, start, taken, value }: Now): { readonly isWrong: boolean; readonly words: string } {
	if (value === null) {
		return { isWrong: false, words: several ? "Pick the first day, then the last." : "Pick a day." };
	}
	const when = whenOf(value.from, value.to);
	const lost = takenIn(taken, value);
	if (lost !== undefined) {
		return { isWrong: true, words: `${when}. ${whenOf(lost)} is taken by now. Pick other days.` };
	}
	if (gone) {
		return { isWrong: true, words: `${when}. ${whenOf(value.from)} is over. Pick other days.` };
	}
	if (begun) {
		const stopped = pressed._tag === "Stopped" ? `${whenOf(pressed.taken)} is taken, so it stays ${when}.` : undefined;
		return { isWrong: false, words: stopped ?? `${when}. It has begun, so you pick the last day.` };
	}
	if (start === null || pressed._tag !== "First") {
		return { isWrong: false, words: when };
	}
	return {
		isWrong: false,
		words:
			pressed.taken === null
				? `${when}. Pick the last day, or leave it at one.`
				: `${whenOf(pressed.taken)} is taken, so it starts again on ${when}.`,
	};
}
