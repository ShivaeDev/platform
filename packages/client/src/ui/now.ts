import { Clock, Duration, Effect, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { pageClock } from "#ui/rested.ts";

// When the clock turns and not a whole minute after the page opened, or what it shows would be late. A timer may come a moment early.
const nextTurn = Effect.fnUntraced(function* (length: number) {
	const next = (Math.floor((yield* Clock.currentTimeMillis) / length) + 1) * length;
	let time = yield* Clock.currentTimeMillis;
	while (time < next) {
		yield* Effect.sleep(next - time);
		time = yield* Clock.currentTimeMillis;
	}
	return time;
});

function turning(every: Duration.Input) {
	const turns = Stream.concat(Stream.fromEffect(Clock.currentTimeMillis), Stream.fromEffectRepeat(nextTurn(Duration.toMillis(every))));
	const times = Atom.make((get) => Stream.provideService(turns, Clock.Clock, get(pageClock)));
	// The next turn is always on its way, and no page should look as if it loaded because of it.
	return Atom.map(times, (time) => (AsyncResult.isSuccess(time) ? AsyncResult.success(time.value) : time));
}

export const now = turning("1 minute");
export const nowInSeconds = turning("1 second");
