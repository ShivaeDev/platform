import type { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component } from "effect/ui";
import { send } from "@shivaedev/client/ui/send.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";

type Connects = Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>;

export interface Joining {
	readonly becomeGuest: Connects;
	readonly reconnect: Connects;
}

// `follow` is for a window whose browser has become a guest in another one.
export function joinCommands({ becomeGuest, reconnect }: Joining) {
	function follow() {
		return reconnect;
	}
	function join() {
		return becomeGuest;
	}
	return {
		follow: send(follow, undefined).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop })),
		join: send(join, undefined).pipe(
			Command.match({ onFailure: () => Message.Joined({ isIn: false }), onSuccess: () => Message.Joined({ isIn: true }) }),
		),
	};
}
