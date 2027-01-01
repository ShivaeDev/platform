import * as Atom from "effect/reactivity/Atom";

// Whether the build writes the page. Nothing can be asked then, so whatever a page need not wait for says that it is not known yet.
export const atBuild = Atom.keepAlive(Atom.make(false));
