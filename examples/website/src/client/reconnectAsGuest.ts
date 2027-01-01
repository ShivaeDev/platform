import type { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component } from "effect/ui";
import { send } from "@shivaedev/client/ui/send.ts";

type ConnectionChange = Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>;

export interface GuestConnection {
	readonly becomeGuest: ConnectionChange;
	readonly reconnect: ConnectionChange;
}

// A visitor becomes a guest, with a session of their own, when they draw a flower. With the site open in two tabs, the other tab is still connected
// as a stranger. It runs this to connect again with the new session. The page itself doesn't wait for it, so neither outcome sends a message.
export function reconnectAsGuest({ reconnect }: GuestConnection) {
	return send(() => reconnect, undefined).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop }));
}
