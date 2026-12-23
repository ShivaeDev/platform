import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import { assertOutcomes, type Expected } from "#server/assertOutcomes.ts";
import { FailedReadout } from "#server/FailedReadout.ts";

type AnyReadout = () => unknown;
type Seen<T> = T extends Effect.Effect<unknown, unknown, unknown> ? T : Effect.Effect<T>;

type ReadoutOf<TSource> = unknown extends TSource
	? Effect.Effect<TSource>
	: TSource extends AnyReadout
		? Seen<ReturnType<TSource>>
		: TSource extends (...parameters: never) => unknown
			? never
			: Effect.Effect<TSource>;
type ReadoutsOf<TSources extends readonly unknown[]> = { readonly [TKey in keyof TSources]: ReadoutOf<TSources[TKey]> }[number];

export const outcomes = Effect.fn("Story.outcomes")(check);

function check<TSources extends readonly unknown[]>(
	rows: {
		readonly [TKey in keyof TSources]: readonly [string, TSources[TKey], Expected<Effect.Success<ReadoutOf<TSources[TKey]>>>];
	},
): Effect.fn.Return<void, never, Effect.Services<ReadoutsOf<TSources>>>;
function* check(rows: readonly (readonly [string, unknown, unknown])[]): Effect.fn.Return<void, never, unknown> {
	const actual: Record<string, unknown>[] = [];
	const expected: Record<string, unknown>[] = [];
	for (const [label, source, value] of rows) {
		const exit = yield* Effect.exit(read(source));
		if (Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)) {
			return yield* Effect.interrupt;
		}
		actual.push({ [label]: Exit.isSuccess(exit) ? exit.value : new FailedReadout(Cause.squash(exit.cause)) });
		expected.push({ [label]: value });
	}
	yield* assertOutcomes(actual, expected);
}

function read(source: unknown) {
	return Effect.suspend(() => {
		const seen = isReadout(source) ? source() : source;
		return isReadout(source) && Effect.isEffect(seen) ? seen : Effect.succeed(seen);
	});
}

function isReadout(source: unknown): source is AnyReadout {
	return typeof source === "function";
}
