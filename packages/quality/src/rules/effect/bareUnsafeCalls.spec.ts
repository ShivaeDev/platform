import { unsafeCalls } from "#rules/effect/unsafeCalls.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const BARE = 'import { DateTime } from "effect";\nexport const reset = DateTime.makeUnsafe(0);\n';

const SHOP = {
	"src/adapters/clock.ts": BARE,
	"src/bare.ts": `import { DateTime, Duration, Effect, Option, Queue } from "effect";
import * as Durations from "effect/Duration";
import { makeUnsafe } from "effect/Latch";
import { Reactivity } from "effect/unstable/reactivity";

export const reset = (header: string) => DateTime.makeUnsafe(Number(header) * 1000); // reported: DateTime.makeUnsafe runs outside an Effect, so it throws on bad input or acts at once. Use DateTime.make, which returns an Option, and give the invalid input a typed outcome.
export const millis = (input: Duration.Input) => Durations.fromInputUnsafe(input); // reported: Durations.fromInputUnsafe runs outside an Effect, so it throws on bad input or acts at once. Use Duration.fromInput, which returns an Option, and give the invalid input a typed outcome, a Duration constructor such as Duration.seconds for a fixed value, or pass the Duration.Input on to the API that accepts it, such as Duration.toMillis.
export const offered = Effect.gen(function* () {
	const queue = yield* Queue.unbounded<number>();
	Queue.offerUnsafe(queue, 1); // reported: Queue.offerUnsafe runs outside an Effect, so it throws on bad input or acts at once. Yield Queue.offer; for a callback source, build the stream with Stream.callback and register the callback inside Effect.sync.
});
export const watch = Effect.gen(function* () {
	const reactivity = yield* Reactivity.Reactivity;
	reactivity.registerUnsafe(["orders"], () => undefined); // reported: reactivity.registerUnsafe runs outside an Effect, so it throws on bad input or acts at once. Yield the Effect that Effect ships beside it, usually the same name without Unsafe, or wrap the call in Effect.sync, Effect.try or Effect.suspend when it is a real side effect.
});
export const latch = makeUnsafe(true); // reported: makeUnsafe runs outside an Effect, so it throws on bad input or acts at once. Yield the Effect that Effect ships beside it
export const created = (on: Date | null) => Option.map(Option.fromNullishOr(on), DateTime.makeUnsafe); // reported: DateTime.makeUnsafe is passed to run outside an Effect, so it throws on bad input or acts at once. Use DateTime.make
export const windowUnsafe = (input: Duration.Input) => Duration.fromInputUnsafe(input); // reported: Use Duration.fromInput
export function parseUnsafe(header: string) {
	return DateTime.makeUnsafe(header); // reported: Use DateTime.make
}
export const parsed = parseUnsafe("2026-11-20");
`,
	"src/clock.spec.ts": BARE,
	"src/clock.test.ts": BARE,
	"src/owned.ts": `import { Context, Effect } from "effect";
import type { RpcSerialization } from "effect/unstable/rpc";
import * as Parse from "#parse.ts";
import { readUnsafe } from "some-library";

export const values = [Parse.dateUnsafe("1"), readUnsafe()];
export const annotations = (map: ReadonlyMap<string, unknown>) => Context.makeUnsafe(map);
export const now = Effect.map(Effect.clock, (clock) => clock.currentTimeMillisUnsafe());
export const wrapped = (wire: RpcSerialization.RpcSerialization["Service"]) => ({
	makeUnsafe: () => wire.makeUnsafe(),
});
export class Wrapped {
	constructor(readonly wire: RpcSerialization.RpcSerialization["Service"]) {}
	makeUnsafe() {
		return this.wire.makeUnsafe();
	}
}
`,
	"src/test-support/clock.ts": BARE,
	"src/wrapped.ts": `import { DateTime, Effect, Queue } from "effect";
import * as EffectModule from "effect/Effect";
import type * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";

interface Registry { subscribe(notify: (value: number) => void): void }

export const offer = (queue: Queue.Queue<number>) => Effect.sync(() => Queue.offerUnsafe(queue, 1));
export const forward = (queue: Queue.Queue<number>, registry: Registry) =>
	Effect.sync(() => registry.subscribe((value) => Queue.offerUnsafe(queue, value)));
export const parsed = (input: string) => Effect.try({ catch: () => "invalid", try: () => DateTime.makeUnsafe(input) });
export const close = (scope: Scope.Closeable, exit: Exit.Exit<unknown>) =>
	EffectModule.suspend(() => Scope.closeUnsafe(scope, exit) ?? EffectModule.void);
`,
	"vitest.config.ts": BARE,
};

ruleStory.it(
	"effect/unsafe-calls names the safe counterpart of each bare …Unsafe call, and accepts calls inside an Effect, members that implement one, the repository's own functions and unchecked files",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(unsafeCalls);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
