import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";

// Where a session's traces on the device go. Empty means the browser's own storage; a test sets one per browser it plays, because all of them share one window.
export const deviceStorage = Atom.keepAlive(Atom.make<Layer.Layer<never>>(Layer.empty));
