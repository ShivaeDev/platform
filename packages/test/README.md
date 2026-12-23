# @shivaedev/test

Vitest tests whose body is an Effect. An application writes its tests with [`@shivaedev/test-story`](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme), which runs on this package; use it directly for a test that needs no story kit, or to build a tester of your own.

```ts
import { expect } from "@effect/vitest";
import { Clock } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { it } from "@shivaedev/test/it.ts";

it.effect("advances the test's time", function* () {
	expect(yield* Clock.currentTimeMillis).toBe(0);
	yield* TestClock.adjust("1 second");
	expect(yield* Clock.currentTimeMillis).toBe(1000);
});
```

In `it.effect` the clock stands at zero until the test moves it. `it.live` runs on real time. Both have `each`, `only`, `skip` and `fails` as in Vitest, and what the body opens closes when the test ends. `it` itself is Vitest's own.

## Wait in real time

Under a clock that stands still, `Effect.sleep` never ends. `withLive` runs one Effect on real time and leaves the test's clock where it is, which a kit needs when it waits for another process:

```ts
import { Effect } from "effect";
import { withLive } from "@shivaedev/test/withLive.ts";

yield* withLive(Effect.sleep("10 millis"));
```

A story waits for a [signal](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md) instead.

## Skip a test that cannot run here

`runIf` takes what the test needs, and a skipped test prints it:

```ts
it.effect.runIf({ configured: process.getuid?.() === 0, requirement: "run it as root" })("hands a folder to another user", function* () {
	// ...
});
```

## Give many tests the same services

`makeEffectIt` makes a tester from a Layer. Each test gets the value of `makeHarness`, and its body can yield the services as well:

```ts
import { expect } from "@effect/vitest";
import { Context, Effect, Layer } from "effect";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";

class Greeting extends Context.Service<Greeting, string>()("test/Greeting") {}

const { effectApp } = makeEffectIt({
	layer: Layer.succeed(Greeting, "hello"),
	makeHarness: () => Effect.map(Greeting, (greeting) => ({ greets: (name: string) => `${greeting} ${name}` })),
});

effectApp("greets by name", function* ({ greets }) {
	expect(greets("Anna")).toBe("hello Anna");
	expect(yield* Greeting).toBe("hello");
});
```

- **The Layer is built once for a test file**, so what a service remembers stays for the next test. The harness is new for each test.
- `around` wraps the harness and the body of every test, for example in a [transaction that rolls back](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#ordinary-tests-rollback).
- `clock` is `"test"`, `"live"` or a UTC `DateTime` at which the clock then stands. A test can choose its own as the last argument: `{ clock: "live" }`. The Layer is always built in real time.

Call `makeEffectIt` in `test-support/` and import the tester from the tests.

## Install

```sh
pnpm add --save-dev @shivaedev/test @effect/vitest effect vitest
```
