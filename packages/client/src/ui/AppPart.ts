import type * as Atom from "effect/reactivity/Atom";

// What a package or a feature adds to the app for as long as somebody is signed in.
export interface AppPart {
	readonly beforeSignOut?: Atom.AtomResultFn<void, unknown, unknown>;
	readonly warm?: readonly Atom.Atom<unknown>[];
}
