import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether the page that somebody asked for still waits for its queries, for a bar or a word in the shell while the page before it stands.
export const isOpening = Atom.keepAlive(Atom.make(false));

export const Opening = UiAtom.share(isOpening, { name: "Opening" });
