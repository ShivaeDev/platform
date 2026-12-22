import { Effect, Stream } from "effect";
import type * as Atom from "effect/reactivity/Atom";

export type ConnectionStatus = "live" | "reconnecting" | "waiting-for-connection";

export interface ClientActivityState {
	readonly catchUps: number;
	readonly commands: number;
	readonly connectionStatus: ConnectionStatus;
	readonly firstSettled: boolean;
	readonly initialQueries: number;
	readonly liveHints: number;
	readonly refreshingAtoms: number;
	readonly resumingQueries: number;
	readonly rpcCalls: number;
	readonly unreflectedCommands: number;
}

export type ClientActivity = Stream.Stream<ClientActivityState> & {
	readonly connectionStatus: Atom.Atom<ConnectionStatus>;
	readonly current: Effect.Effect<ClientActivityState>;
	readonly firstSettled: Atom.Atom<boolean>;
	readonly rendered: Effect.Effect<void>;
};

export const Activity = Symbol.for("@shivaedev/contract/ClientActivity");

export interface ActiveClient {
	readonly [Activity]: ClientActivity;
}

export function clientActivity(client: ActiveClient): ClientActivity {
	return client[Activity];
}

export function isClientIdle(state: ClientActivityState): boolean {
	return state.rpcCalls === 0 && state.refreshingAtoms === 0 && state.resumingQueries === 0 && state.catchUps === 0;
}

export function isClientSettled(state: ClientActivityState): boolean {
	return state.commands === 0 && state.initialQueries === 0 && state.unreflectedCommands === 0 && state.resumingQueries === 0 && state.catchUps === 0;
}

export function activityScreenSignal(activity: ClientActivity) {
	function screenState(state: ClientActivityState) {
		return { connectionStatus: state.connectionStatus, pending: !(isClientSettled(state) && isClientIdle(state)) };
	}
	return Object.assign(Stream.map(activity, screenState), { current: Effect.map(activity.current, screenState) });
}
