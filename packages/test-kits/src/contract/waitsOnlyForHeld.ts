import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";

export interface HeldWork {
	readonly streamed: boolean;
}

// The client counts its work and does not name it, so the held replies excuse as much of each count as they can explain.
export function waitsOnlyForHeld(state: ClientActivityState, held: readonly HeldWork[]): boolean {
	const streamed = held.some((reply) => reply.streamed);
	const calls = held.filter((reply) => !reply.streamed).length;
	const reading = state.refreshingAtoms + state.initialQueries + state.resumingQueries;
	return (
		state.rpcCalls <= calls
		&& (streamed || (state.unreflectedCommands <= calls && state.catchUps === 0))
		&& (streamed || state.commands < calls || reading === 0)
	);
}
