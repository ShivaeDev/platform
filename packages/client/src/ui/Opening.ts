import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether the page that somebody asked for still waits for its queries, for a bar or a word in the shell while the page before it stands.
export const Opening = UiAtom.share(Atom.keepAlive(Atom.make(false)), { name: "Opening" });
