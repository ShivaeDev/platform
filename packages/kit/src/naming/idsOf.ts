import { Predicate } from "effect";

const DEEP = 2;

export function idsIn(sent: unknown, depth = 0): readonly unknown[] {
	return Predicate.isObject(sent) && depth <= DEEP
		? Object.entries(sent).flatMap(([name, value]) => (/^id$|Id$/u.test(name) ? [value] : idsIn(value, depth + 1)))
		: [];
}

// The ids in what a press sends, so the button of one row stays itself when the row above it goes. A message may carry the record itself,
// `Message.Opened({ note })`, and a command has its input inside.
export function idsOf(...sent: readonly unknown[]) {
	return sent
		.flatMap((each) => idsIn(each))
		.map((id) => ` ${id}`)
		.join("");
}

// The other plain values in it, for a row whose records have no id.
export function dataOf(...sent: readonly unknown[]) {
	return sent
		.filter(Predicate.isObject)
		.flatMap((each) => Object.values(each).filter((value) => !(Predicate.isObject(value) || Predicate.isFunction(value))))
		.join(" ");
}
