import { Cause, Option, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { queryPersistence } from "#adapters/queryPersistence.ts";
import { readHeld } from "#heldAtoms.ts";
import { retainedQueries } from "#retainedQueries.ts";
import type { StoredForm } from "#storedQueries.ts";

const runtimes = new WeakMap<Atom.Atom<unknown>, Atom.AtomRuntime<unknown, unknown>>();

export function queryRuntime(query: Atom.Atom<unknown>): Atom.AtomRuntime<unknown, unknown> | undefined {
	return runtimes.get(query);
}

const unreachable = Predicate.isTagged("RpcClientError");
const denied = Predicate.isTagged("QueryReadDenied");
const gone = Predicate.or(denied, Predicate.isTagged("NotFound"));

export function retainQuery<A, E>(
	runtime: Atom.AtomRuntime<unknown, unknown>,
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	stored?: StoredForm<A>,
) {
	const snapshot = Atom.make<Option.Option<AsyncResult.Success<A, E>>>(Option.none()).pipe(Atom.setIdleTTL(0));
	const retained = Atom.transform(atom, (get): AsyncResult.AsyncResult<A, E> => {
		get.mount(snapshot);
		const owner = get.once(retainedQueries);
		const persistence = stored === undefined ? undefined : get.once(queryPersistence);
		owner.take(retained);
		get.addFinalizer(() => {
			if (Option.isSome(Option.flatten(readHeld(get, snapshot)))) {
				owner.keep(retained, snapshot, runtime);
			}
		});
		if (stored !== undefined && persistence !== undefined && Option.isNone(get.once(snapshot))) {
			Option.map(persistence.restore(stored, runtime), (value) => get.set(snapshot, Option.some(AsyncResult.success<A, E>(value))));
		}
		function persist(result: AsyncResult.AsyncResult<A, E>) {
			if (stored === undefined || persistence === undefined || result.waiting) {
				return;
			}
			if (AsyncResult.isSuccess(result)) {
				persistence.save(stored, result.value, runtime);
			} else if (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), gone)) {
				persistence.drop(stored, runtime);
			}
		}
		function display(result: AsyncResult.AsyncResult<A, E>) {
			if (AsyncResult.isSuccess(result) && !result.waiting) {
				get.set(snapshot, Option.some(result));
			} else if (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), denied)) {
				get.set(snapshot, Option.none());
			}
			persist(result);
			// A query that starts while the connection is down fails before it has shown anything.
			const unanswered =
				AsyncResult.isInitial(result) || (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), unreachable));
			const kept = unanswered ? Option.flatten(readHeld(get, snapshot)) : Option.none<AsyncResult.Success<A, E>>();
			return Option.match(kept, { onNone: () => result, onSome: AsyncResult.waiting });
		}
		const context = new Proxy(get, {
			get: (target, key, receiver) =>
				key === "setSelf" ? (value: AsyncResult.AsyncResult<A, E>) => get.setSelf(display(value)) : Reflect.get(target, key, receiver),
		});
		return display(atom.read(context));
	}).pipe(Atom.setIdleTTL(0));
	runtimes.set(retained, runtime);
	return retained;
}
