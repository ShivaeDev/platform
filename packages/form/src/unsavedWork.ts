import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";
import { fromRef } from "#refs.ts";

// It belongs to the page and not to one registry, because whatever ends the page takes the text of every form with it.
const places = AtomRef.make(0);

export const unsavedWork: Atom.Atom<boolean> = Atom.map(fromRef(places), (count) => count > 0);

export function holdUnsavedWork(): () => void {
	places.update((count) => count + 1);
	return () => {
		places.update((count) => count - 1);
	};
}
