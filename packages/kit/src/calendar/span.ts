import { Array as Arr, Order } from "effect";

export interface Span {
	readonly from: string;
	readonly to: string;
}

const byFirstDay = Order.mapInput(Order.String, ({ from }: Span) => from);
const earlier = Order.min(Order.String);
const later = Order.max(Order.String);

export function sharesDay(one: Span, other: Span) {
	return one.from <= other.to && other.from <= one.to;
}

// From one day to the other, whichever somebody pressed first.
export function spanOf(one: string, other: string): Span {
	return { from: earlier(one, other), to: later(one, other) };
}

export function holds(span: Span | null, day: string) {
	return span !== null && span.from <= day && day <= span.to;
}

// The first day of `span` that somebody else has.
export function takenIn(taken: readonly Span[], span: Span): string | undefined {
	const shared = taken.filter((each) => sharesDay(each, span));
	return Arr.isReadonlyArrayNonEmpty(shared) ? later(Arr.min(shared, byFirstDay).from, span.from) : undefined;
}
