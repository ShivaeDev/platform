import { Clock, Context, type DateTime, Effect } from "effect";

// Hears each moment at which the answer that is being read stops being true, although nobody writes anything then.
export const MomentRecorder = Context.Reference<(moment: DateTime.Utc) => void>("@shivaedev/changes/MomentRecorder", {
	defaultValue: () => () => undefined,
});

// One look at the clock both answers and records, so a moment that comes while the query still reads is never missed.
export const isAhead = Effect.fnUntraced(function* (moment: DateTime.Utc) {
	const { epochMilliseconds } = moment;
	if (Number.isNaN(epochMilliseconds)) {
		return yield* Effect.die(new Error("isAhead got a moment that is no date; decode it with a schema where it comes in"));
	}
	if ((yield* Clock.currentTimeMillis) >= epochMilliseconds) {
		return false;
	}
	(yield* MomentRecorder)(moment);
	return true;
});
