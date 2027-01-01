import { Context } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";

interface Watching {
	readonly onConnect?: (registry: AtomRegistry.AtomRegistry) => void;
	readonly onOpen?: (registry: AtomRegistry.AtomRegistry) => void;
}

// A story learns here when the app opens its page and connects, also where it only starts the app's own entry.
export const PageWatch = Context.Reference<Watching>("@shivaedev/client/PageWatch", { defaultValue: () => ({}) });
