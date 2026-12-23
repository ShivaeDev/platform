import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { activityState } from "#adapters/activityState.ts";
import { clientConnection } from "#adapters/clientConnection.ts";
import type { LiveStatus } from "#live.ts";
import { commandRuns } from "#runningCommands.ts";

export type ActivityTracker = ReturnType<typeof makeActivity>;

export function makeActivity(factory: Atom.RuntimeFactory) {
	const { activity, change, hold, setConnection } = activityState();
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
	function watch<A, E>(atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>, subscription: Atom.Atom<LiveStatus<unknown>>) {
		return Atom.transform(atom, (get) => {
			get.mount(connection.status);
			const refreshing = counter((delta) => change("refreshingAtoms", delta));
			const resuming = counter((delta) => change("resumingQueries", delta));
			const initial = counter((delta) => change("initialQueries", delta));
			let received = false;
			let active = true;
			let published = false;
			let shown: AsyncResult.AsyncResult<A, E> | undefined;
			function busy(result: AsyncResult.AsyncResult<A, E>) {
				const rereading = get.once(subscription).rereading;
				return result.waiting || AsyncResult.isInitial(result) || (AsyncResult.isFailure(result) && rereading);
			}
			function observe(result: AsyncResult.AsyncResult<A, E>) {
				if (!active) {
					return;
				}
				received ||= !AsyncResult.isInitial(result);
				initial.set(!received);
				shown = result;
				refreshing.set(busy(result));
			}
			get.addFinalizer(() => {
				active = false;
				refreshing.release();
				resuming.release();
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
			get.subscribe(subscription, (status) => {
				if (!active) {
					return;
				}
				resuming.set(status.resuming);
				if (shown !== undefined) {
					refreshing.set(busy(shown));
				}
			});
			if (!published) {
				observe(value);
			}
			return value;
		}).pipe(Atom.setIdleTTL(0));
	}
	return {
		activity: Object.assign(activity, { connectionStatus: connection.status }),
		catchUp: <A, E, R>(request: Effect.Effect<A, E, R>) =>
			Effect.acquireUseRelease(
				Effect.sync(() => begin("catchUps")),
				() => request,
				(end) => Effect.sync(end),
			),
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
