import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";

// Counts the new connections, for what the server ties to a session and forgets with it.
export const connectionRenewals = Atom.make(0).pipe(Atom.keepAlive);

// The server knows an open connection by the session it began with, so a page whose session is known again asks for a new one.
export function renewConnection<E, R, TRuntimeError>(
	client: { readonly renew: Effect.Effect<void, E, R>; readonly runtime: Atom.AtomRuntime<R, TRuntimeError> },
	registry: AtomRegistry.AtomRegistry,
) {
	return Effect.tap(AtomRegistry.getResult(registry, client.runtime.atom(client.renew).pipe(Atom.setIdleTTL(0))), () =>
		Effect.sync(() => registry.update(connectionRenewals, (count) => count + 1)),
	);
}
