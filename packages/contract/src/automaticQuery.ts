import { Cause, Option, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { AutomaticQueryOptions } from "#AutomaticQueryOptions.ts";
import type { LiveStatus } from "#live.ts";
import { recordCompletion, recordSubscription } from "#queryProgress.ts";
import { queryResult } from "#queryResult.ts";
import { statusResult } from "#statusResult.ts";

function isDenial(cause: Cause.Cause<unknown>) {
	return Option.exists(Cause.findErrorOption(cause), Predicate.isTagged("QueryReadDenied"));
}

type GateOptions<A, E> = AutomaticQueryOptions<A, E> & { readonly ownerFailure: (get: Atom.AtomContext) => Error | undefined };
export function automaticQuery<A, E>({
	anchor,
	clientStatuses,
	equivalent,
	ownerFailure,
	paused,
	ready,
	signals,
	source,
	statuses,
	subscription,
	subscriptionVersion,
}: GateOptions<A, E>) {
	const gated = Atom.readable(
		(get) => {
			get.mount(signals);
			const error = ownerFailure(get);
			if (error !== undefined) {
				const failure = AsyncResult.failure(Cause.die(error));
				get.set(signals, recordCompletion(get.once(signals), failure));
				return failure;
			}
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
			let denied = false;
			let stopSource: (() => void) | undefined;
			get.addFinalizer(() => stopSource?.());
			get.set(ready, false);
			get.set(signals, { ...get.once(signals), pending: true, subscription: "opening" });
			const token = {};
			let active = true;
			function show(result: AsyncResult.AsyncResult<A, unknown>) {
				get.setSelf(result);
				get.set(signals, recordCompletion(get.once(signals), result));
			}
			function observe(value: LiveStatus<unknown>) {
				dispatcher.scheduleTask(() => {
					if (active) {
						for (const state of [statuses, clientStatuses]) {
							registry.update(state, (current) => new Map([...current, [token, value]]));
						}
					}
				}, 0);
				if (value.connection === "live" && get.once(subscriptionVersion) > openingVersion) {
					denied = false;
					registry.set(ready, true);
				}
				get.set(signals, recordSubscription(get.once(signals), value));
			}
			get.addFinalizer(() => {
				active = false;
				for (const state of [statuses, clientStatuses]) {
					if (registry.getNodes().has(state)) {
						registry.update(state, (current) => {
							const next = new Map(current);
							next.delete(token);
							return next;
						});
					}
				}
			});
			// The answer a status settles shows before observe records the read's end, so the client is not idle one step early.
			get.subscribe(subscription.status, (status) => {
				const result = statusResult(status, get.self<AsyncResult.AsyncResult<A, E>>());
				if (result === undefined) {
					return;
				}
				if (status.connection === "failed" && AsyncResult.isFailure(result) && isDenial(result.cause)) {
					denied = true;
					registry.set(ready, false);
					stopSource?.();
					stopSource = undefined;
				}
				show(result);
			});
			get.addFinalizer(registry.subscribe(subscription.status, observe, { immediate: true }));
			function start() {
				if (stopSource !== undefined) {
					return;
				}
				const publish = queryResult<A, E>(equivalent, (value) => {
					if (!denied) {
						show(value);
					}
				});
				stopSource = registry.subscribe(source, publish, { immediate: true });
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
			get.addFinalizer(registry.subscribe(paused, (value) => registry.set(subscription.paused, value), { immediate: true }));
			get.subscribe(paused, (value) => {
				if (!value && get.once(subscription.status).connection !== "failed") {
					get.refresh(subscription.connection);
				}
			});
			// The subscription settles its own failures, so a failed connection means its runtime never started; no retry recovers it.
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
	return gated;
}
