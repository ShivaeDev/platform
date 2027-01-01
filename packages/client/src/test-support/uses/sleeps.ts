import { Clock, Duration, Effect } from "effect";

function turns(visibility: "hidden" | "visible") {
	return Effect.sync(() => {
		Object.defineProperty(document, "visibilityState", { configurable: true, value: visibility });
		document.dispatchEvent(new Event("visibilitychange"));
	});
}

// The clock goes on while a phone sleeps and no timer does, so what was to happen meanwhile has not happened when somebody comes back.
export const sleeps = Effect.fnUntraced(function* (time: Duration.Input) {
	const clock = yield* Clock.Clock;
	const { currentTimeMillis } = clock;
	yield* Effect.acquireRelease(turns("hidden"), () => Effect.sync(() => Reflect.deleteProperty(document, "visibilityState")));
	Object.assign(clock, { currentTimeMillis: Effect.map(currentTimeMillis, (at) => at + Duration.toMillis(time)) });
	yield* turns("visible");
});
