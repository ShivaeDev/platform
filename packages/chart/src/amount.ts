import { DateTime, Duration } from "effect";

// What an axis measures. A `Duration` brings its own steps and words, and is drawn in milliseconds.
export type Amount = Duration.Duration | number;
export type Place = Date | DateTime.DateTime | Duration.Duration | number;

// What is no number, such as a share of nothing, is a value that is missing.
export function amountOf(value: unknown) {
	const amount = Duration.isDuration(value) ? Duration.toMillis(value) : value;
	return typeof amount === "number" && Number.isFinite(amount) ? amount : undefined;
}

export function placeOf(place: Place) {
	return DateTime.isDateTime(place) ? DateTime.toEpochMillis(place) : Number(Duration.isDuration(place) ? Duration.toMillis(place) : place);
}
