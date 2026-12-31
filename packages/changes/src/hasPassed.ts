import { Clock, Context, type DateTime, Effect } from "effect";

// Hears each moment at which the answer that is being read stops being true, although nobody writes anything then.
export const MomentRecorder = Context.Reference<(moment: DateTime.Utc) => void>("@shivaedev/changes/MomentRecorder", {
	defaultValue: () => () => undefined,
});

// One look at the clock both answers and records, so a moment that comes while the query still reads is never missed.
export const hasPassed = Effect.fn("Changes.hasPassed")(function* (moment: DateTime.Utc) {
	if ((yield* Clock.currentTimeMillis) >= moment.epochMilliseconds) {
		return true;
	}
	(yield* MomentRecorder)(moment);
	return false;
});
