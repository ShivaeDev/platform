import { Effect, Stream } from "effect";
import type { ClientActivity, ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";

export interface HeldWork {
	// Accepted commands that wait for a rerun the server holds, or undefined while the server holds a read the kit cannot attribute: a rerun or a query's first read.
	readonly awaitingReruns: number | undefined;
	readonly commands: number;
}

// A command the server holds stays sent and unreflected; every other command has its reply and its push on the screen.
export function signalBeside(activity: ClientActivity, held: () => HeldWork): ScreenSignal {
	function settled(state: ClientActivityState) {
		const { awaitingReruns, commands } = held();
		if (state.commands !== commands) {
			return false;
		}
		if (awaitingReruns === undefined) {
			return state.unreflectedCommands >= commands;
		}
		return state.initialQueries === 0 && state.unreflectedCommands === commands + awaitingReruns;
	}
	function screenState(state: ClientActivityState) {
		return { pending: !settled(state) };
	}
	return Object.assign(Stream.map(activity, screenState), { current: Effect.map(activity.current, screenState) });
}
