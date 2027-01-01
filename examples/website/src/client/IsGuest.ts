import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether this browser has a guest session, which a visitor gets by drawing a flower. Only then does the page read the chalk of everybody else.
export const IsGuest = UiAtom.share(Atom.make(false), { name: "IsGuest" });
