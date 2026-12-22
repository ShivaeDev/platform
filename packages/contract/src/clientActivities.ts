import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { activityState } from "#adapters/activityState.ts";
import { clientConnection } from "#adapters/clientConnection.ts";
import { querySignals, querySubscription, shareQuerySignals } from "#querySignals.ts";
import { commandRuns } from "#runningCommands.ts";
import { wrapAtom } from "#wrapAtom.ts";

export type ActivityTracker = ReturnType<typeof makeActivity>;

export function makeActivity(factory: Atom.RuntimeFactory) {
	const { activity, change, excuse, hold, rendered, setConnection } = activityState();
	const connection = clientConnection(factory, setConnection, activity);
	function begin(key: "catchUps" | "rpcCalls" | "commands" | "unreflectedCommands") {
		change(key, 1);
		return () => change(key, -1);
	}
	function track<A, E, R>(effect: Effect.Effect<A, E, R>, command = false) {
		return Effect.acquireUseRelease(
			Effect.sync(() => {
				const ends = command ? [commandRuns(), begin("rpcCalls"), begin("commands")] : [begin("rpcCalls")];
				return () => {
					for (const end of ends) {
						end();
					}
				};
			}),
			() => effect,
			(end) => Effect.sync(end),
		);
	}
	function counter(apply: (delta: number) => void) {
		let pending = false;
		function set(next: boolean) {
			if (pending !== next) {
				pending = next;
				apply(next ? 1 : -1);
			}
		}
		return { release: () => set(false), set };
	}
	function watch<A, E>(atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>, warm: (get: Atom.AtomContext) => boolean) {
		const watched = wrapAtom(atom, (get) => {
			get.mount(connection.status);
			const refreshing = counter((delta) => change("refreshingAtoms", delta));
			const resuming = counter((delta) => change("resumingQueries", delta));
			const initial = counter((delta) => change("initialQueries", delta));
			// A warm query no screen reads, or one that shows a stored or retained result, does not hold back the first reveal.
			const excused = counter(excuse);
			const signals = querySignals(atom);
			let received = false;
			let active = true;
			let published = false;
			let shown: AsyncResult.AsyncResult<A, E> | undefined;
			const subscription = querySubscription(atom);
			function busy(result: AsyncResult.AsyncResult<A, E>) {
				const rereading = subscription !== undefined && get.once(subscription).rereading;
				return result.waiting || AsyncResult.isInitial(result) || (AsyncResult.isFailure(result) && rereading);
			}
			function observe(result: AsyncResult.AsyncResult<A, E>) {
				if (!active) {
					return;
				}
				received ||= !AsyncResult.isInitial(result);
				initial.set(!received);
				excused.set(!received && (warm(get) || get.once(signals).retained === true));
				shown = result;
				refreshing.set(busy(result));
			}
			get.subscribe(signals, ({ retained }) => {
				if (active) {
					excused.set(!received && (warm(get) || retained === true));
				}
			});
			get.addFinalizer(() => {
				active = false;
				refreshing.release();
				resuming.release();
				excused.release();
				initial.release();
			});
			function publish(result: AsyncResult.AsyncResult<A, E>) {
				published = true;
				get.setSelf(result);
				observe(result);
			}
			// An extra query listener would make abandoned screen work look observed.
			const context = new Proxy(get, { get: (target, key, receiver) => (key === "setSelf" ? publish : Reflect.get(target, key, receiver)) });
			const value = atom.read(context);
			if (subscription !== undefined) {
				get.subscribe(subscription, (status) => {
					if (!active) {
						return;
					}
					resuming.set(status.resuming);
					if (shown !== undefined) {
						refreshing.set(busy(shown));
					}
				});
			}
			if (!published) {
				observe(value);
			}
			return value;
		});
		shareQuerySignals(watched, atom);
		return watched;
	}
	return {
		activity: Object.assign(activity, { connectionStatus: connection.status, firstSettled: connection.firstSettled, rendered }),
		catchUp: <A, E, R>(request: Effect.Effect<A, E, R>) =>
			Effect.acquireUseRelease(
				Effect.sync(() => begin("catchUps")),
				() => request,
				(end) => Effect.sync(end),
			),
		hint: () => change("liveHints", 1),
		hold: <A, E, R>(effect: Effect.Effect<A, E, R>) =>
			track(
				Effect.acquireUseRelease(
					Effect.sync(hold),
					() => effect,
					(end) => Effect.sync(end),
				),
				true,
			),
		reflecting: () => begin("unreflectedCommands"),
		statuses: connection.statuses,
		track,
		watch,
	};
}
