# Time and signals

For someone whose story depends on a date, a timer or work that finishes later. A story's clock stands still until a verb moves it, and a story waits for a signal instead of sleeping.

## Start at a certain time

Pass a UTC `DateTime` as the story's `clock`, or as the kit's when all its stories need it. A verb moves it with `TestClock.adjust`:

```ts
app.it(
	"a day later, the worker shows the next date",
	[],
	function* ({ aDayPasses, click, settle, text }) {
		yield* click("button");
		yield* settle();
		expect(text("#worker")).toBe("Worker: since Oct 17");

		yield* aDayPasses();

		yield* click("button");
		yield* settle();
		expect(text("#worker")).toBe("Worker: since Oct 18");
	},
	{ clock: DateTime.makeUnsafe("2026-10-17T12:34:56.000Z") },
);
```

- **In a whole app, use [`host.timePasses("1 day")`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) instead.** It also runs the jobs that came due and keeps people signed in.
- **Order.** Records written in a row share one timestamp. A story about their order moves the clock between the writes.
- **Libraries that read the wall clock**, such as Better Auth or JOSE, ignore the story's clock. Wrap the work in `withControlledDate(effect)` from `@shivaedev/test-story/server/adapters/withControlledDate.ts`. A kit on `appTestDatabase` has it already.
- **A native HTTP handler** follows the clock only when it gets the Effect context, as with `HttpEffect.toWebHandlerWith(context)`.

## Let a timer fire

Before a verb moves the clock, the timer must have started. Otherwise the time passes first and the timer never fires. `untilTimer(interval)` from `@shivaedev/test-story/server/watchedClock.ts` waits for the start of the next sleep of exactly that length:

```ts
import { Queue } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";

verbs: (engine, story) => ({
	untilDeliveryTimer: () => untilTimer("1 second"),
	twoSecondsPass: () => Effect.andThen(TestClock.adjust("2 seconds"), Queue.take(engine.delivered)),
}),
```

It also sees sleeps that started earlier in the story, one for each call, so two calls wait for two timers.

A retry waits a random time around its delay. Provide `randomDraw(0.5)` from `@shivaedev/test-story/server/randomDraw.ts` where the kit runs it, and each wait is exactly its delay.

## Wait for a signal

`until` from `@shivaedev/test-story/server/until.ts` reads a stream up to the first value that matches and returns it:

```ts
import { SubscriptionRef } from "effect";
import { until } from "@shivaedev/test-story/server/until.ts";

const ready = yield* until(
	SubscriptionRef.changes(status),
	(value) => value === "ready",
	{ name: "worker ready" },
);
```

When the signal may already have come, use a stream that starts with the current value, such as `SubscriptionRef.changes` or `AtomRegistry.toStream`. When the engine offers a `Deferred` or a queue, wait for that directly.

A process or a device outside the story often gives no signal, so its kit has to ask again and again. Under a clock that stands still `Effect.sleep` never ends; `withLive` runs one Effect in real time and leaves the story's clock where it is:

```ts
import { withLive } from "@shivaedev/test-story/server/withLive.ts";

yield* withLive(Effect.sleep("10 millis"));
```
