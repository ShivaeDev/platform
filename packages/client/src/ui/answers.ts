import { type Cause, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { isMissing, isWaitingForConnection } from "#ui/readFailure.ts";
import { watchingSession } from "#ui/refusedSession.ts";

export type Query = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
// `null` is a query that this address or this person has no use for: its answer is null at once.
export type Queries = Readonly<Record<string, Query | null>>;

export type Answers =
	| { readonly _tag: "Failed"; readonly cause: Cause.Cause<unknown>; readonly missing: boolean; readonly waiting: boolean }
	| { readonly _tag: "Reading" }
	| { readonly _tag: "Read"; readonly stale: boolean; readonly values: Readonly<Record<string, unknown>>; readonly waiting: boolean };

const unasked: Query = Atom.make(AsyncResult.success(null));
const reading: Answers = { _tag: "Reading" };

export const watched = Atom.family((query: Query) => watchingSession(query));

function failureIn(results: readonly AsyncResult.AsyncResult<unknown, unknown>[]) {
	return results.filter(AsyncResult.isFailure).find((result) => Option.isNone(AsyncResult.value(result)) && !isWaitingForConnection(result.cause));
}

// What several queries have for a view that needs them all. It goes with the view, because only the queries outlast one.
export function answersOf(queries: Queries, reads: (query: Query) => Query = watched): Atom.Atom<Answers> {
	const read = Object.entries(queries).map(([name, query]) => ({ name, query: query === null ? unasked : reads(query) }));
	const answers = Atom.readable<Answers>(
		(get) => {
			const results = read.map(({ query }) => get(query));
			const failed = failureIn(results);
			const waiting = results.some((result) => result.waiting);
			if (failed !== undefined) {
				return { _tag: "Failed", cause: failed.cause, missing: isMissing(failed.cause), waiting };
			}
			const values = read.flatMap(({ name }, at) => {
				const value = Option.flatMap(Option.fromUndefinedOr(results[at]), AsyncResult.value);
				return Option.isSome(value) ? [[name, value.value] as const] : [];
			});
			return values.length < read.length
				? reading
				: { _tag: "Read", stale: results.some(AsyncResult.isFailure), values: Object.fromEntries(values), waiting };
		},
		(refresh) => {
			for (const { query } of read) {
				refresh(query);
			}
		},
	);
	return Atom.setIdleTTL(answers, 0);
}
