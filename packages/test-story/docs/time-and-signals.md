# Time and signals

For someone whose story depends on a date, a timer or work that finishes later. A story's clock stands still until a verb moves it, and a story waits for a signal instead of sleeping.

## Start at a certain time

Pass a UTC `DateTime` as the story's `clock`, or as the kit's when all its stories need it. Code that reads the time through Effect sees that instant until a verb moves the clock:

```ts
import * as TestClock from "effect/testing/TestClock";

verbs: (engine, story) => ({
	aDayPasses: () => {
		story.tell("a day passes");
		return TestClock.adjust("1 day");
	},
}),
```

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

- **Order.** Records written in a row share one timestamp. A story about their order moves the clock between the writes, and the query needs a [unique last column to sort by](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md#the-newest-few-of-each-group).
- **Where the clock reaches.** Hosts, workers and screens that `create` or a trait opens run on it. The kit's `layer` does not, because its services outlive the story. A native HTTP handler needs the Effect context from when it was made, as with `HttpEffect.toWebHandlerWith(context)`.
- **Libraries that read the wall clock**, such as Better Auth or JOSE, ignore it. Wrap the work in `withControlledDate(effect)` from `@shivaedev/test-story/server/adapters/withControlledDate.ts`, and `Date` follows the story's clock too.
- **Long jumps sign people out.** `signInAgain(auth, userId)` from `@shivaedev/test-kits/identity/adapters/betterAuth.ts` mints a new session for the same account.

## Let a timer fire

Before a verb moves the clock, the timer must have started. Otherwise the time passes first and the timer never fires. `untilTimer(interval)` from `@shivaedev/test-story/server/watchedClock.ts` waits for the start of the next sleep of that length, and `passes(interval, then)` moves the clock and waits for what the timer sets off:

```ts
import { Queue } from "effect";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";

verbs: (engine, story) => ({
	untilDeliveryTimer: () => {
		story.tell("wait until the delivery timer starts");
		return untilTimer("1 second");
	},
	twoSecondsPass: () => {
		story.tell("two seconds pass and the delivery completes");
		return passes("2 seconds", Queue.take(engine.delivered));
	},
}),
```

```ts
deliveries.it("delivers after its timer fires", [], function* ({ send, untilDeliveryTimer, twoSecondsPass }) {
	yield* send("parcel");
	yield* untilDeliveryTimer();

	const delivered = yield* twoSecondsPass();

	expect(delivered).toBe("parcel");
});
```

`untilTimer` sees every sleep that started earlier in the story as well. It takes them in order and skips other lengths, so two calls wait for two timers. It says that a sleep started, not that it still runs.

A screen with a debounce or another timer can let the driver move the clock: acquire `yield* watchedClock` from the same module in `create` and pass it to [`screenDriver`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#wait-for-the-page) as `clock`, and to the app's atom runtime.

## Fix a random wait

A retry waits a random time around its delay. Provide `randomDraw(0.5)` from `@shivaedev/test-story/server/randomDraw.ts` where the kit runs it, and each jittered wait is exactly its delay. `0` gives four fifths of it and `1` six fifths.

```ts
reconnects: () => {
	story.tell("the client reconnects");
	return engine.client.reconnect.pipe(Effect.provide(randomDraw(0.5)), Effect.forkScoped);
},
```

`Random.nextInt` keeps its own numbers.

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

When the signal may already have come, use a stream that starts with the current value, such as `SubscriptionRef.changes` or `AtomRegistry.toStream`. A wait that finds nothing within 5 seconds of real time, or whose stream ends, fails with the `name` you gave it and the last value it saw. When the engine offers a `Deferred` or a queue, wait for that directly.

A process or a device outside the story often gives no signal, so its kit has to ask again and again. Under a clock that stands still `Effect.sleep` never ends; `withLive` runs one Effect in real time and leaves the story's clock where it is:

```ts
import { withLive } from "@shivaedev/test-story/server/withLive.ts";

yield* withLive(Effect.sleep("10 millis"));
```

These helpers already have a wait of their own:

- `untilLogged` on a [log recorder](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md#log-lines) and `untilSpan` on an [OTLP receiver](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md#telemetry-that-an-app-exports).
- `received`, `completed` and `untilAbandoned` on a [fake HTTP service](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#wait-for-a-request).
- `settle`, `sync` and `find` on a [screen](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#wait-for-the-page).
