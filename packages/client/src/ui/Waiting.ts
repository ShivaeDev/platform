import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether a page waits for its queries, also the first one, which has no page before it.
export const isWaiting = Atom.keepAlive(Atom.make(false));

export const Waiting = UiAtom.share(isWaiting, { name: "Waiting" });
