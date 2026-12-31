import { Cause, Effect, Option, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { isUnauthorized } from "@shivaedev/errors/taxonomy.ts";
import { afterRead } from "#adapters/afterRead.ts";

export interface SessionWatch {
	readonly recheck: Effect.Effect<unknown, unknown>;
	readonly refusedAgain: () => void;
}

export const sessionWatch = Atom.keepAlive(Atom.make<SessionWatch | undefined>(undefined));

type Query = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;

const refusedBySession = new WeakMap<SessionWatch, WeakSet<Query>>();

function refusedQueries(watch: SessionWatch): WeakSet<Query> {
	const known = refusedBySession.get(watch) ?? new WeakSet<Query>();
	refusedBySession.set(watch, known);
	return known;
}

function asksAgain(registry: AtomRegistry, watch: SessionWatch, query: Query) {
	const queries = refusedQueries(watch);
	const again = queries.has(query);
	queries.add(query);
	const answer = again ? Effect.sync(watch.refusedAgain) : Effect.tap(watch.recheck, () => Effect.sync(() => registry.refresh(query)));
	afterRead(answer);
}

const denied = Predicate.isTagged("QueryReadDenied");

// A read that fails leaves what stood there before, unless the person may no longer see it.
function withPrevious<A, E>(result: AsyncResult.AsyncResult<A, E>, previous: Option.Option<AsyncResult.AsyncResult<A, E>>) {
	const keeps = AsyncResult.isFailure(result) && Option.isNone(result.previousSuccess) && !Option.exists(Cause.findErrorOption(result.cause), denied);
	return keeps ? AsyncResult.failureWithPrevious(result.cause, { previous, waiting: result.waiting }) : result;
}

// A server that refuses a query because nobody is signed in has the session asked for once more. One it refuses again needs a new sign-in.
export function watchingSession<A, E>(query: Atom.Atom<AsyncResult.AsyncResult<A, E>>): Atom.Atom<AsyncResult.AsyncResult<A, E>> {
	return Atom.transform(query, (get) => {
		const result = withPrevious(get(query), get.self<AsyncResult.AsyncResult<A, E>>());
		const watch = get(sessionWatch);
		if (watch === undefined || result.waiting) {
			return result;
		}
		if (AsyncResult.isSuccess(result)) {
			refusedQueries(watch).delete(query);
		} else if (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), isUnauthorized)) {
			asksAgain(get.registry, watch, query);
		}
		return result;
	});
}
