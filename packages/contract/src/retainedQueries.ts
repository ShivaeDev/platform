import { Duration, Option } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { runtimeTimer } from "#adapters/runtimeTimer.ts";

export const RETAINED_CAPACITY = 100;
const RETAINED_FOR = Duration.minutes(5);

type RetainedQuery = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;

export const retainedQueries = Atom.keepAlive(
	Atom.make((get) => {
		const idle = new Map<RetainedQuery, { readonly release: () => void; readonly expire: () => void }>();
		get.addFinalizer(() => idle.clear());
		return {
			idle: () => [...idle.keys()],
			keep: <A>(query: RetainedQuery, snapshot: Atom.Writable<Option.Option<A>>, runtime: Atom.AtomRuntime<unknown, unknown>) => {
				const registry = get.registry;
				const unmount = registry.mount(snapshot);
				function release() {
					idle.delete(query);
					stop();
					unmount();
				}
				function expire() {
					registry.set(snapshot, Option.none());
					release();
				}
				idle.set(query, { expire, release });
				const stop = registry.mount(runtimeTimer(runtime, RETAINED_FOR, expire));
				while (idle.size > RETAINED_CAPACITY) {
					const oldest = idle.keys().next().value;
					if (oldest !== undefined) {
						idle.get(oldest)?.expire();
					}
				}
			},
			take: (atom: RetainedQuery) => idle.get(atom)?.release(),
		};
	}),
);
