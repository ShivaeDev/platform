import { Effect, SubscriptionRef } from "effect";
import { type ClientActivityState, type ConnectionStatus, isClientSettled } from "#clientActivity.ts";

export function activityState() {
	let held = 0;
	let excused = 0;
	let screenRendered = false;
	let connection: ConnectionStatus = "live";
	const state = Effect.runSync(
		SubscriptionRef.make<ClientActivityState>({
			catchUps: 0,
			commands: 0,
			connectionStatus: "live",
			firstSettled: false,
			initialQueries: 0,
			liveHints: 0,
			refreshingAtoms: 0,
			resumingQueries: 0,
			rpcCalls: 0,
			unreflectedCommands: 0,
		}),
	);
	const waiting: ((current: ClientActivityState) => ClientActivityState)[] = [];
	let updating = false;
	// An update wakes its readers at once, and one of them may end a screen, whose queries then update again.
	function update(change: (current: ClientActivityState) => ClientActivityState) {
		waiting.push(change);
		if (updating) {
			return;
		}
		updating = true;
		try {
			for (let next = waiting.shift(); next !== undefined; next = waiting.shift()) {
				Effect.runSync(SubscriptionRef.update(state, next));
			}
		} finally {
			updating = false;
		}
	}
	function publish() {
		const connectionStatus = held > 0 ? "waiting-for-connection" : connection;
		update((current) => (current.connectionStatus === connectionStatus ? current : { ...current, connectionStatus }));
	}
	function latched(current: ClientActivityState): ClientActivityState {
		// The first reveal waits for first results and commands, not for what a resume reads again.
		const settled = isClientSettled({ ...current, catchUps: 0, initialQueries: current.initialQueries - excused, resumingQueries: 0 });
		return screenRendered && !current.firstSettled && settled ? { ...current, firstSettled: true } : current;
	}
	return {
		activity: Object.assign(SubscriptionRef.changes(state), { current: SubscriptionRef.get(state) }),
		change: (key: Exclude<keyof ClientActivityState, "connectionStatus" | "firstSettled">, delta: number) => {
			update((current) => latched({ ...current, [key]: current[key] + delta }));
		},
		excuse: (delta: number) => {
			excused += delta;
			update(latched);
		},
		hold: () => {
			held += 1;
			publish();
			return () => {
				held -= 1;
				publish();
			};
		},
		rendered: Effect.sync(() => {
			screenRendered = true;
			update(latched);
		}),
		setConnection: (connectionStatus: ConnectionStatus) => {
			connection = connectionStatus;
			publish();
		},
	};
}
