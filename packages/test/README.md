# @shivaedev/test

Effect tests should spend their lines on the behavior they check. This package gives ordinary tests and reusable fixtures one Vitest runner, so a generator can use the application's services and a controlled clock without repeating the runner around every test.

## Why you want this

Wrapping every body in `Effect.gen` hides the test's work, and copying a runner into each fixture makes service and clock setup drift. Pass the generator itself and read the test from top to bottom:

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

That is a whole test. The body starts at time zero and advances its clock by one second. For a suite that needs services, the same package makes a tester from a Layer and a harness, so the suite defines its plumbing once and each spec keeps its own work.

## Using it

### How to think about it

There are two ways to enter the runner. `it.effect` and `it.live` are the ordinary testers: their body receives Vitest's test context and uses services it provides inside its own Effect. `makeEffectIt` defines a tester for a reusable fixture: its body receives a harness first, then the test context, and can yield the services its Layer provides.

A **Layer** describes how to acquire the fixture's services. `makeEffectIt` builds it in a Vitest file fixture and retains the resulting Effect **Context**, the map from service keys to service values. A **harness** is the value made for one test using those services. It can hold a service, a fixture identifier or the domain entry points the test needs. The **test context** is Vitest's context, with the test's name, assertion helpers and hooks; it is a different thing from Effect's Context.

Keep the two lifetimes separate. The file owns the acquired Layer and its scope; its finalizers finish before Vitest reports the file complete. Each test makes its harness and runs its body in a separate scope. Harnesses, wrappers, generator bodies and `each` bodies may acquire resources through that Scope; their finalizers run on success, failure and interruption. Scope is available per test and is not added to the file Context. A shared service can retain mutable state across tests; a fresh harness alone does not reset it. Put application-state isolation in the fixture that owns that state, such as a database transaction wrapper.

The work usually splits into two parts:

1. Once per fixture, define its Layer, `makeHarness` and, when needed, an `around` wrapper in test support.
2. In every test, write the generator and the assertions. For a test with no reusable fixture, use `it.effect` directly.

### 1. Once per fixture: services and the harness

```ts
import { expect } from "@effect/vitest";
import { Clock, Context, Effect, Layer } from "effect";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";

class Token extends Context.Service<Token, string>()("test/Token") {}

const { effectApp } = makeEffectIt({
	layer: Layer.succeed(Token, "from-layer"),
	makeHarness: (context) =>
		Effect.gen(function* () {
			return {
				name: context.task.name,
				token: yield* Token,
			};
		}),
});

effectApp("reads the fixture's services", function* (harness, context) {
	expect(harness.token).toBe("from-layer");
	expect(harness.name).toBe(context.task.name);
	expect(yield* Token).toBe("from-layer");
});
```

The Layer supplies `Token`. `makeHarness` runs for the test and reads that same service; the generator receives its result and can also yield `Token` directly. Harness fields and provided services keep their types. A body that requires a service the Layer does not provide does not type-check.

A fixture that needs no services uses `Layer.empty`. This separate module replaces the token fixture above:

```ts
import { expect } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";

const { effectApp } = makeEffectIt({
	layer: Layer.empty,
	makeHarness: () => Effect.succeed({ shelf: 0 }),
});

effectApp("uses a harness without services", function* (harness) {
	expect(harness.shelf).toBe(0);
});
```

There is no placeholder service. The harness is still inferred, and a body that tries to yield `Token` from this fixture does not compile. The Layer itself must have no unmet service requirements: compose its dependencies before passing it to the factory.

#### Wrapping the harness and body

This alternative token fixture adds a tracing wrapper:

```ts
import { expect } from "@effect/vitest";
import { Context, Effect, Layer } from "effect";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";

class Token extends Context.Service<Token, string>()("test/Token") {}

const { effectApp } = makeEffectIt({
	around: (effect) => Effect.withSpan(effect, "test.token"),
	layer: Layer.succeed(Token, "from-layer"),
	makeHarness: () => Effect.service(Token),
});

effectApp("reads the harness", function* (token) {
	expect(token).toBe("from-layer");
});
```

`around` receives the Effect that makes the harness and then runs the body. The wrapper also has the Layer's services. This is where a fixture composes its tracing or transaction boundary. The database package owns whether that transaction rolls back; this runner does not add a database policy. The later examples use the first token fixture, whose harness contains `token` and `name`.

`@shivaedev/test-story` builds domain stories above it and owns traits, verbs, engine stepping and failure narration. Use those helpers when the test needs their vocabulary; use this runner when defining the fixture underneath. An application-owned story kit can lease PostgreSQL through its file Layer, use `around` for real-commit resets or local rollback, and acquire servers, native RPC clients and React roots through per-test Scope. The [order feature kit](https://github.com/ShivaeDev/platform/tree/main/packages/react/src/test-support/order-example) demonstrates that composition; [test-story’s kit guide](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#whole-stack-application-kits) explains the application’s isolation, seed and screen responsibilities.

### 2. In every test: the generator

```ts
import { expect } from "@effect/vitest";
import { Effect } from "effect";
import { it } from "@shivaedev/test/it.ts";

it.effect("reads an Effect result", function* ({ task }) {
	expect(task.name).toBe("reads an Effect result");
	expect(yield* Effect.succeed(3)).toBe(3);
});

it.effect("accepts an Effect-returning body", () => Effect.sync(() => expect(3).toBe(3)));

it.effect.each([1, 2])("passes the case %s", function* (count) {
	expect(yield* Effect.succeed(count)).toBe(count);
});
```

The ordinary body receives Vitest's context. An `each` body receives the table case instead. Both generator and Effect-returning bodies are accepted. `it` itself remains the plain Vitest tester.

For a fixture's `effectApp.each`, the arguments are the case, harness and context:

```ts
effectApp.each(["alpha", "beta"])("checks %s", function* (item, harness, context) {
	expect(context.task.name).toContain(item);
	expect(harness.token).toBe("from-layer");
});
```

This uses the token fixture from the first example. Case and harness types are inferred. A synchronous DOM fixture test can return `Effect.sync(() => expect(harness.token).toBe("from-layer"))`; the harness, services and per-test Scope are the same for both body forms.

`it.effect`, `it.live` and a fixture's `effectApp` also take `fails`, `only` and `skip` as Vitest does. A test that depends on its environment is gated with `runIf`, which takes a requirement `{ configured, requirement }` that names what the test needs, never a bare boolean, so a skip is never silent:

```ts
it.effect.runIf({ configured: process.getuid?.() === 0, requirement: "run it as root" })("hands a folder to another user", function* () {
	// ...
});
```

When `configured` is false, the test is skipped and declaring it writes `<test name> skipped: <requirement>` to stderr, which Vitest shows even though the file passes. Test-sql's `postgresTestUrl(name)` returns such a requirement for a PostgreSQL URL.

### Choosing which clock runs the test

`it.effect` uses TestClock; `it.live` uses live time. A fixture defaults to `clock: "test"`. Its factory may choose `clock: "live"`, and a single test may override the factory in either direction:

```ts
effectApp(
	"reads live time",
	function* () {
		expect(yield* Clock.currentTimeMillis).toBeGreaterThan(1_000_000);
	},
	{ clock: "live" },
);
```

The override changes the per-test environment used by the wrapper, harness and body. A UTC `DateTime` also works as `clock`: it selects native TestClock and sets its initial instant before the wrapper or harness runs. `TestClock.adjust` advances that clock explicitly. For example, `{ clock: DateTime.makeUnsafe("2026-10-17T12:34:56.000Z") }` pins time to that UTC instant; import `DateTime` from `effect`. The same option is available on a fixture's factory.

Worker acquisition is separate: a Layer that reads the default Clock while it is being built sees live time, even when its tests use TestClock.

A `Clock.Clock` supplied by the fixture's Layer takes precedence over the runner's default Clock in the wrapper, harness and body. Reads and sleeps use that fixture Clock, including explicit advancement when it is a native TestClock.

Both test and live clock fixtures install a fresh native TestConsole for each test. `Console.log` from `effect` is captured by `TestConsole.logLines` from `effect/testing/TestConsole`; one test's output does not carry into the next.

### Waiting for a typed readiness condition

`eventually(effect, options)` retries the Effect's typed failures until it succeeds or uses its retry budget. It uses the active Clock: under TestClock it advances time with `TestClock.adjust`; under live time it waits with `Effect.sleep`.

```ts
import { eventually } from "@shivaedev/test/eventually.ts";

effectApp("reaches the selected time", function* () {
	const readyAt = yield* eventually(
		Effect.gen(function* () {
			const now = yield* Clock.currentTimeMillis;
			return now >= 50 ? now : yield* Effect.fail("too-early");
		}),
		{ interval: "7 millis", times: 8 },
	);

	expect(readyAt).toBe(56);
});
```

The attempts see 0, 7, 14 and subsequent multiples of 7 through 56 milliseconds. `times` counts retries after the initial attempt, so `times: 0` tries once. When the budget runs out, the final typed failure remains the failure. `timeout` sets an elapsed-time budget on the active clock, checked after a failed attempt. `wait` replaces the interval delay with a settlement Effect, so adapters such as React testing can own how pending work settles.

A thrown assertion is a defect, so it escapes on the first attempt. Interruption also escapes immediately. Capture an assertion with `Effect.try` only when its failure means the state is not ready yet:

```ts
effectApp("retries a readiness assertion", function* () {
	let attempts = 0;

	yield* eventually(
		Effect.try(() => {
			attempts += 1;
			expect(attempts).toBe(3);
		}),
		{ interval: "1 millis", times: 3 },
	);

	expect(attempts).toBe(3);
});
```

This distinction applies under both clocks. The helper preserves the Effect's success, error and service types.

### Waiting in live time without advancing TestClock

Use `withLive(effect)` from `@shivaedev/test/withLive.ts` for a real-time sleep or readiness poll in a low-level test harness or hook. Stories instead use their [controlled clock and engine signals](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#pinning-time). Under TestClock it delegates to native `TestClock.withLive`; under a live clock it runs the Effect directly. The surrounding clock is restored afterward, so waiting for external work does not move virtual token expiry.

```ts
import { withLive } from "@shivaedev/test/withLive.ts";

yield* withLive(Effect.sleep("10 millis"));
yield* withLive(eventually(queueIsEmpty, { interval: "10 millis", times: 100 }));
```

The entire wrapped Effect, including readiness checks and retry delays, uses live time. The same call works when a `makeEffectIt` fixture defaults to a live clock and one test opts into TestClock. Success, typed failure and service requirements are preserved.

### API

Import the module that defines the name; the package has no root entry. Every source module is available through its `.ts` subpath.

- `@shivaedev/test/it.ts`: `it`, with generator-aware `effect` and `live` testers.
- `@shivaedev/test/adapters/makeEffectIt.ts`: `makeEffectIt({ layer, makeHarness, around?, clock? })`, returning `{ effectApp }`.
- `@shivaedev/test/eventually.ts`: `eventually(effect, options?)` and `EventuallyOptions`.
- `@shivaedev/test/withLive.ts`: `withLive(effect)`, a live-time region under either clock.
- `@shivaedev/test/adapters/runVitest.ts`: `runVitest({ root, include, env?, tests?, reporter?, hookTimeout?, allowOnly? })`, an Effect that runs nested Vitest fixtures for runner stories. It closes the runner after collecting test outcomes, metadata, module errors and unhandled errors.
- `@shivaedev/test/types.ts`: `AnyTestLayer`, `EffectClock`, `EffectTestOptions`, `EffectTestBody`, `EffectTest`, `EffectTester`, `MakeEffectItOptions`, `MakeEffectItResult`, `EffectItTest`, `EffectItTester` and `EffectIt`.

`eventually` waits `"10 millis"` between attempts by default; omitting `times` leaves retries unbounded.

### Install, setup and limits

```sh
pnpm add --save-dev @shivaedev/test @effect/vitest effect vitest
```

The package declares `effect` as a peer and `@effect/vitest` as an optional peer. The Vitest runner modules require `@effect/vitest`; install it when using them. The package requires Node.js 24 or later. Use peer versions compatible with the package's `package.json`.

- Define a fixture tester in test support and import it from Vitest tests. Calling `makeEffectIt` declares a Vitest fixture; it is not an application runtime factory.
- An unbounded readiness poll can run until Vitest ends the test. Set a retry budget when the condition may never become true.
