import { Clock, type DateTime, Effect } from "effect";

// The earliest moment at which a run that is open must be asked again. A run counts only what was ahead when it began: a moment
// that had passed would start it again without end, and one that passes while it still reads must not be missed.
export function rerunMoment() {
	let began = Number.NEGATIVE_INFINITY;
	let earliest = Number.POSITIVE_INFINITY;
	return {
		// A timer may fire a millisecond early, and what ran then would still see the old day.
		comes: Effect.gen(function* () {
			if (earliest === Number.POSITIVE_INFINITY) {
				return yield* Effect.never;
			}
			let left = earliest - (yield* Clock.currentTimeMillis);
			while (left > 0) {
				yield* Effect.sleep(left);
				left = earliest - (yield* Clock.currentTimeMillis);
			}
		}),
		record: ({ epochMilliseconds }: DateTime.Utc) => {
			if (epochMilliseconds > began) {
				earliest = Math.min(earliest, epochMilliseconds);
			}
		},
		runBegins: Effect.map(Clock.currentTimeMillis, (now) => {
			began = now;
			earliest = Number.POSITIVE_INFINITY;
		}),
	};
}
