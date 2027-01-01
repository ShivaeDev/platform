import { Clock, Duration, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { pageHidden } from "#pageHidden.ts";
import { pageClock } from "#ui/rested.ts";

// When the clock turns and not a whole minute after the page opened, or what it shows would be late.
function turning(every: Duration.Input) {
	const length = Duration.toMillis(every);
	const times = Atom.make((get) => {
		// The timer of a phone that sleeps stands still, so read the time again when somebody comes back.
		get(pageHidden);
		const time = Effect.gen(function* () {
			const at = yield* Clock.currentTimeMillis;
			yield* Effect.sync(() => get.refreshSelf()).pipe(Effect.delay(length - (at % length)), Effect.forkScoped);
			return at;
		});
		return Effect.provideService(time, Clock.Clock, get(pageClock));
	});
	return Atom.map(times, AsyncResult.getOrThrow);
}

export const now = turning("1 minute");
export const everySecond = turning("1 second");
