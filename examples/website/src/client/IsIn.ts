import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

// Whether this visitor has drawn a flower. Only then does the page ask for the chalk of everybody else.
export const IsIn = UiAtom.share(Atom.make(false), { name: "IsIn" });
