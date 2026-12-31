import type { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";

// The server knows an open connection by the session it began with, so a page whose session is known again asks for a new one.
export function renewConnection<E, R, TRuntimeError>(
	client: { readonly renew: Effect.Effect<void, E, R>; readonly runtime: Atom.AtomRuntime<R, TRuntimeError> },
	registry: AtomRegistry.AtomRegistry,
) {
	return AtomRegistry.getResult(registry, client.runtime.atom(client.renew).pipe(Atom.setIdleTTL(0)));
}
