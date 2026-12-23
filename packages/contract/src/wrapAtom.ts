import * as Atom from "effect/reactivity/Atom";

export function wrapAtom<A>(atom: Atom.Atom<A>, read: (get: Atom.AtomContext) => A): Atom.Atom<A> {
	let wrapped = Atom.transform(atom, read, { initialValueTarget: atom });
	if (atom.keepAlive) {
		wrapped = Atom.keepAlive(wrapped);
	} else if (atom.idleTTL !== undefined) {
		wrapped = Atom.setIdleTTL(wrapped, atom.idleTTL);
	}
	return wrapped;
}
