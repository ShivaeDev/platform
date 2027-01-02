import { decimalOf, tidy } from "#ui/sheet/written/decimalOf.ts";
import { couldSwap, firstOf, isDate, isPointed } from "#ui/sheet/written/readDay.ts";
import type { Answers, Writing } from "#ui/sheet/written/Writing.ts";

function withoutWords(text: string) {
	return text.replace(/\p{L}+\.?|\p{Sc}/gu, "");
}

function only<A>(found: readonly (A | undefined)[]): A | "mixed" | undefined {
	const [one, ...others] = new Set(found.filter((each) => each !== undefined));
	return others.length === 0 ? one : "mixed";
}

// An American Excel makes 3 April of 04/03/2026 and leaves 13/04/2026 as it stands.
function mayBeSwapped(days: readonly string[]) {
	const dates = days.filter(isDate);
	return dates.length > 0 && dates.every(couldSwap) && days.some((text) => !isPointed(text) && firstOf(text) !== undefined);
}

// One clear line tells for all others. Only what the schema calls a number tells how numbers are written: 31.12.2026 or a phone number in the next
// column says nothing about decimals.
export function writingOf(numbers: readonly string[], days: readonly string[], answers: Answers = {}): Writing {
	return {
		decimal: answers.decimal ?? only(numbers.map((text) => decimalOf(tidy(withoutWords(text))))),
		first: answers.first ?? only(days.map((text) => (isPointed(text) ? undefined : firstOf(text)))),
		swapped: mayBeSwapped(days) ? answers.swapped : false,
	};
}
