import * as Atom from "effect/reactivity/Atom";

// Who a page's connection belongs to. Another person gets a connection of their own.
export const socketIdentity = Atom.make<string | undefined>(undefined);
