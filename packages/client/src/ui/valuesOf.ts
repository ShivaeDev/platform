import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { AtomOf } from "#ui/atomsOf.ts";

type ResultIn<TQuery> = TQuery extends Atom.Atom<infer TResult> ? TResult : never;
type AnswerIn<TResult> = [TResult] extends [AsyncResult.AsyncResult<infer A, unknown>] ? A : TResult;
type ValueIn<TQuery> = TQuery extends null ? null : TQuery extends readonly (infer TEach)[] ? readonly ValueIn<TEach>[] : AnswerIn<ResultIn<TQuery>>;
type OneOf<TQuery> = TQuery extends readonly (infer TEach)[] ? TEach : TQuery;

export type ErrorIn<TQuery> = ResultIn<OneOf<TQuery>> extends AsyncResult.AsyncResult<unknown, infer E> ? E : never;

// What a view gets for what it asks in `queries`.
export type ValuesOf<TQueries> = { readonly [K in keyof TQueries]: ValueIn<AtomOf<TQueries[K]>> };
