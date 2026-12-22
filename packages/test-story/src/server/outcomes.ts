import * as Effect from "effect/Effect";
import { assertOutcomes, type Expected } from "#server/assertOutcomes.ts";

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
): Effect.fn.Return<void, Effect.Error<ReadoutsOf<TSources>>, Effect.Services<ReadoutsOf<TSources>>>;
function* check(rows: readonly (readonly [string, unknown, unknown])[]) {
	const actual: Record<string, unknown>[] = [];
	const expected: Record<string, unknown>[] = [];
	for (const [label, source, value] of rows) {
		const seen = isReadout(source) ? source() : Effect.succeed(source);
		actual.push({ [label]: Effect.isEffect(seen) ? yield* seen : seen });
		expected.push({ [label]: value });
	}
	yield* assertOutcomes(actual, expected);
}

function isReadout(source: unknown): source is AnyReadout {
	return typeof source === "function";
}
