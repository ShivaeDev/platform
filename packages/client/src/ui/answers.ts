import { type Cause, Equal, Hash, Option, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { queryRequest } from "@shivaedev/contract/queryRequest.ts";
import { mayNotRead } from "@shivaedev/contract/retainQuery.ts";
import { isMissing, isWaitingForConnection } from "#ui/readFailure.ts";
import { watchingSession } from "#ui/refusedSession.ts";

type Query = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
type AnyAtom = Atom.Atom<unknown>;
// Several of one kind are a list, and so are their answers. `null` is a query that this address or this person has no use for: its answer is
// null at once. Any other atom is what the device keeps, and has its value at once.
export type Queries = Readonly<Record<string, AnyAtom | null | readonly AnyAtom[]>>;

export type Answers =
	| { readonly _tag: "Failed"; readonly cause: Cause.Cause<unknown>; readonly denied: boolean; readonly missing: boolean; readonly waiting: boolean }
	| { readonly _tag: "Reading" }
	| { readonly _tag: "Read"; readonly stale: boolean; readonly values: Readonly<Record<string, unknown>>; readonly waiting: boolean };

const unasked: Query = Atom.make(AsyncResult.success(null));
const reading: Answers = { _tag: "Reading" };

const asResult = Atom.family(
	(atom: AnyAtom): Query =>
		Atom.transform(atom, (get) => {
			const value = get(atom);
			return AsyncResult.isAsyncResult(value) ? value : AsyncResult.success(value);
		}),
);
export const watched = Atom.family((query: AnyAtom) => watchingSession(asResult(query), query));

function failureIn(results: readonly AsyncResult.AsyncResult<unknown, unknown>[]) {
	return results.filter(AsyncResult.isFailure).find((result) => Option.isNone(AsyncResult.value(result)) && !isWaitingForConnection(result.cause));
}

function sameQueries(left: Queries[string], right: Queries[string]) {
	return Array.isArray(left) && Array.isArray(right) ? left.length === right.length && left.every((each, at) => each === right[at]) : left === right;
}

function personOf(query: AnyAtom | null | undefined) {
	return query ? queryRequest(query)?.subject : undefined;
}

export function asksOther(before: Queries, now: Queries): boolean {
	return Object.entries(before).some(([name, query]) => {
		const [left, right] = [[query].flat(), [now[name] ?? null].flat()];
		return left.some((each, at) => each !== null && right[at] && personOf(each) !== personOf(right[at]));
	});
}

export function peopleIn(queries: Queries): string {
	const people = Object.values(queries).map((query) => [query].flat().map(personOf).find(Predicate.isNotUndefined));
	return [...new Set(people)].filter(Predicate.isNotUndefined).join(" ");
}

// Two that ask the same are equal, so a view whose state changes reads again only when that changes what it asks.
export class Asked implements Equal.Equal {
	readonly queries: Queries;
	readonly stays: boolean;

	constructor(queries: Queries, stays: boolean) {
		this.queries = queries;
		this.stays = stays;
	}

	asksLike({ queries }: Asked) {
		const names = Object.keys(this.queries);
		return (
			names.length === Object.keys(queries).length
			&& names.every((name) => name in queries && sameQueries(this.queries[name] ?? null, queries[name] ?? null))
		);
	}
	[Equal.symbol](that: unknown): boolean {
		return that instanceof Asked && this.stays === that.stays && this.asksLike(that);
	}
	[Hash.symbol](): number {
		const queries = Object.values(this.queries)
			.flat()
			.filter((each) => each !== null);
		return queries.reduce((hash, query) => Hash.combine(hash, Hash.random(query)), Hash.string(Object.keys(this.queries).join()));
	}
}

function together(queries: readonly Query[]): Query {
	return Atom.readable(
		(get) => AsyncResult.all(queries.map((query) => get(query))),
		(refresh) => {
			for (const query of queries) {
				refresh(query);
			}
		},
	);
}

function readOf(query: Queries[string], reads: (query: AnyAtom) => Query): Query {
	if (query === null) {
		return unasked;
	}
	return Atom.isAtom(query) ? reads(query) : together(query.map(reads));
}

export function answersOf(queries: Queries, reads: (query: AnyAtom) => Query = watched): Atom.Atom<Answers> {
	const read = Object.entries(queries).map(([name, query]) => ({ name, query: readOf(query, reads) }));
	const answers = Atom.readable<Answers>(
		(get) => {
			const results = read.map(({ query }) => get(query));
			const failed = failureIn(results);
			const waiting = results.some((result) => result.waiting);
			if (failed !== undefined) {
				const { cause } = failed;
				const denied = Object.values(queries)
					.flat()
					.some((query) => query !== null && mayNotRead(query, cause));
				return { _tag: "Failed", cause, denied, missing: isMissing(cause), waiting };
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
