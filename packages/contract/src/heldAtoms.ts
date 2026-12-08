import { Option } from "effect";
import type * as Atom from "effect/reactivity/Atom";

// A disposed registry drops every node before it runs the finalizers and listeners that still write, and reading an atom it no longer holds
// throws, so a mounted atom without a node is being torn down and is neither read nor written.
export function readHeld<A>(get: Atom.AtomContext, atom: Atom.Atom<A>): Option.Option<A> {
	return get.registry.getNodes().has(atom) ? Option.some(get.once(atom)) : Option.none();
}

export function updateHeld<A>(get: Atom.AtomContext, atom: Atom.Writable<A>, change: (current: A) => A): void {
	Option.map(readHeld(get, atom), (current) => get.set(atom, change(current)));
}
