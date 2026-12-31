import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { LiveStatus } from "#live.ts";
import { queryResult } from "#queryResult.ts";
import type { StreamAnchor } from "#reflectedStream.ts";
import { statusResult } from "#statusResult.ts";

interface AutomaticQueryOptions<A, E> {
	readonly anchor: (registry: object) => StreamAnchor;
	readonly equivalent: (left: A, right: A) => boolean;
	readonly source: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly statuses: Atom.Writable<ReadonlyMap<object, LiveStatus<unknown>>>;
	readonly subscription: { readonly connection: Atom.Atom<unknown>; readonly status: Atom.Atom<LiveStatus<unknown>> };
	readonly subscriptionVersion: Atom.Atom<number>;
}

export function automaticQuery<A, E>({ anchor, equivalent, source, statuses, subscription, subscriptionVersion }: AutomaticQueryOptions<A, E>) {
	const ready = Atom.make(false);
	return Atom.readable(
		(get) => {
			const mounted = anchor(get.registry);
			mounted.mounted = true;
			get.addFinalizer(() => {
				mounted.mounted = false;
				mounted.reflection?.detach(mounted);
			});
			get.mount(subscriptionVersion);
			const openingVersion = get.once(subscriptionVersion);
			get.refresh(subscription.connection);
			const registry = get.registry;
			const dispatcher = registry.schedulerAsync.makeDispatcher();
			let stopSource: (() => void) | undefined;
			get.addFinalizer(() => stopSource?.());
			get.set(ready, false);
			const token = {};
			let active = true;
			function show(result: AsyncResult.AsyncResult<A, unknown>) {
				get.setSelf(result);
			}
			function observe(value: LiveStatus<unknown>) {
				dispatcher.scheduleTask(() => {
					if (active) {
						registry.update(statuses, (current) => new Map([...current, [token, value]]));
					}
				}, 0);
				if (value.connection === "live" && get.once(subscriptionVersion) > openingVersion) {
					registry.set(ready, true);
				}
			}
			get.addFinalizer(() => {
				active = false;
				if (registry.getNodes().has(statuses)) {
					registry.update(statuses, (current) => new Map([...current].filter(([owner]) => owner !== token)));
				}
			});
			get.addFinalizer(registry.subscribe(subscription.status, observe, { immediate: true }));
			function start() {
				if (stopSource !== undefined) {
					return;
				}
				stopSource = registry.subscribe(source, queryResult<A, E>(equivalent, show), { immediate: true });
			}
			get.once(ready);
			get.subscribe(ready, (value) => {
				if (value) {
					start();
				} else {
					const previous = get.self<AsyncResult.AsyncResult<A, E>>();
					if (Option.isSome(previous)) {
						show(AsyncResult.waiting(previous.value));
					}
				}
			});
			get.subscribe(subscription.status, (status) => {
				const result = statusResult(status, get.self<AsyncResult.AsyncResult<A, E>>());
				if (result !== undefined) {
					show(result);
				}
			});
			// The subscription settles its own failures, so a failed connection means its runtime never started, such as a protocol Layer
			// that failed while building; no retry can recover it.
			get.subscribe(
				subscription.connection,
				(connection) => {
					if (AsyncResult.isAsyncResult(connection) && AsyncResult.isFailure(connection)) {
						show(AsyncResult.failure(connection.cause));
					}
				},
				{ immediate: true },
			);
			if (get.once(ready)) {
				start();
				return get.once(source);
			}
			return AsyncResult.initial(true);
		},
		(refresh) => {
			refresh(ready);
			refresh(subscription.connection);
		},
	).pipe(Atom.setIdleTTL(0));
}
