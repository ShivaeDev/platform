import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether a page waits for its queries, also the first one, which has no page before it.
export const Waiting = UiAtom.share(Atom.keepAlive(Atom.make(false)), { name: "Waiting" });
