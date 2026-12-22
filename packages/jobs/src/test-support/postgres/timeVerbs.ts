import { Clock, Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { untilWork } from "#test/workers.ts";

export const passTime = Effect.fnUntraced(function* (engine: DatabaseEngine, duration: Duration.Input) {
	const millis = Duration.toMillis(Duration.fromInputUnsafe(duration));
	const now = yield* Clock.currentTimeMillis;
	yield* Effect.promise(() => engine.clock.setTime(now + millis));
	yield* TestClock.adjust(duration);
	yield* Effect.promise(() => engine.clock.tick(0));
});

export function timeVerbs(engine: DatabaseEngine, tell: (line: string) => void) {
	return {
		pgBossClockPasses: (duration: Duration.Input) =>
			Effect.gen(function* () {
				tell(
					`${Duration.format(Duration.fromInputUnsafe(duration))} pass on the PostgreSQL clock and pg-boss's timers fire, while the runtime clock stands still`,
				);
				const now = yield* Clock.currentTimeMillis;
				yield* Effect.promise(() => engine.clock.setTime(now + Duration.toMillis(Duration.fromInputUnsafe(duration))));
				yield* Effect.promise(() => engine.clock.tick(0));
			}),
		pgBossClockTicks: (duration: Duration.Input) => {
			tell(`pg-boss's clock ticks through ${Duration.format(Duration.fromInputUnsafe(duration))}, firing each of its timers when it falls due`);
			return Effect.promise(() => engine.clock.tick(Duration.toMillis(Duration.fromInputUnsafe(duration))));
		},
		runtimeClockCatchesUp: (duration: Duration.Input) => {
			tell(`the runtime clock catches up by ${Duration.format(Duration.fromInputUnsafe(duration))}`);
			return TestClock.adjust(duration);
		},
		timePasses: (duration: Duration.Input) => {
			tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass on the runtime and PostgreSQL clocks`);
			return passTime(engine, duration);
		},
		untilWakeScheduled: (within: Duration.Input) => {
			tell(`wait until a pg-boss worker has set a timer to wake within ${Duration.format(Duration.fromInputUnsafe(within))}`);
			const latest = Duration.toMillis(Duration.fromInputUnsafe(within));
			return untilWork(engine.work, () => (engine.clock.delays.some((delay) => delay > 0 && delay <= latest) ? true : undefined)).pipe(
				Effect.timeout("20 seconds"),
			);
		},
	};
}
