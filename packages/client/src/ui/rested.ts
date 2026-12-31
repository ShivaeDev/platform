import { Clock, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { queryRequest, rememberRequest } from "@shivaedev/contract/queryRequest.ts";

type Query<A, E> = Atom.Atom<AsyncResult.AsyncResult<A, E>>;

const PAUSE = "300 millis";

// The clock of the app that is open. A story turns that one.
export const pageClock = Atom.keepAlive(Atom.make<Clock.Clock>(Clock.Clock.defaultValue()));

const restedFor = Atom.family((query: Query<unknown, unknown>) => {
	const isOver = Atom.make((get) => Effect.provideService(Effect.sleep(PAUSE), Clock.Clock, get(pageClock)));
	const later = Atom.readable<AsyncResult.AsyncResult<unknown, unknown>>(
		(get) => (AsyncResult.isSuccess(get(isOver)) ? get(query) : AsyncResult.initial(true)),
		(refresh) => refresh(query),
	);
	const request = queryRequest(query);
	if (request !== undefined) {
		rememberRequest(later, request);
	}
	return later;
});

// A query that is asked once somebody has wanted it for a moment, such as the search for what they are still typing. One that they no longer
// want by then is never asked.
// It keeps the query's own type, because that says who may ask it.
export function rested<TQuery extends Query<unknown, unknown>>(query: TQuery): TQuery;
export function rested(query: Query<unknown, unknown>) {
	return restedFor(query);
}
