import { Clock, Duration, Effect } from "effect";

function comesBack(isHidden: boolean) {
	return Effect.sync(() => {
		Object.defineProperty(document, "visibilityState", { configurable: true, value: isHidden ? "hidden" : "visible" });
		document.dispatchEvent(new Event("visibilitychange"));
	});
}

// The clock goes on while a phone sleeps and no timer does, so what was to happen meanwhile has not happened when somebody comes back.
export const sleeps = Effect.fnUntraced(function* (time: Duration.Input) {
	const clock = yield* Clock.Clock;
	const { currentTimeMillis } = clock;
	yield* Effect.acquireRelease(comesBack(true), () => Effect.sync(() => Reflect.deleteProperty(document, "visibilityState")));
	Object.assign(clock, { currentTimeMillis: Effect.map(currentTimeMillis, (at) => at + Duration.toMillis(time)) });
	yield* comesBack(false);
});
