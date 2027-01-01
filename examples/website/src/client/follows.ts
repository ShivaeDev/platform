import type { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component } from "effect/ui";
import { send } from "@shivaedev/client/ui/send.ts";

type Connects = Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>;

export interface Joining {
	readonly becomeGuest: Connects;
	readonly reconnect: Connects;
}

// For a window whose browser has become a guest in another one.
export function follows({ reconnect }: Joining) {
	function follow() {
		return reconnect;
	}
	return send(follow, undefined).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop }));
}
