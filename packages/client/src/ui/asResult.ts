import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import { queryRequest, rememberRequest } from "@shivaedev/contract/queryRequest.ts";
import { atBuild } from "#atBuild.ts";
import { watchingSession } from "#ui/refusedSession.ts";

type Query = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;

const resultOf = Atom.family((query: Query) => {
	const result = Atom.transform(watchingSession(query), (get, watched) =>
		AsyncResult.success(get(atBuild) ? AsyncResult.initial<unknown, unknown>(true) : get(watched)),
	);
	const request = queryRequest(query);
	if (request !== undefined) {
		rememberRequest(result, request);
	}
	return result;
});

// A query whose loading and failure the view draws itself: its answer is the `AsyncResult`, there from the start.
// It keeps who may ask it. A failure is told nowhere else.
export function asResult<A, E, TChecks = never>(query: ContractQuery<A, E, TChecks>): ContractQuery<AsyncResult.AsyncResult<A, E>, never, TChecks>;
export function asResult(query: Query): Query {
	return resultOf(query);
}
