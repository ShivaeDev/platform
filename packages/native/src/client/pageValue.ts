import * as Atom from "effect/reactivity/Atom";

// A value of the page itself and not of one registry, because the phone sets it before the app renders.
export function pageValue<A>(initial: A) {
	let current = initial;
	const watchers = new Set<() => void>();
	return {
		atom: Atom.readable<A>((get) => {
			function watcher() {
				get.setSelf(current);
			}
			watchers.add(watcher);
			get.addFinalizer(() => watchers.delete(watcher));
			return current;
		}),
		get: () => current,
		set: (next: A) => {
			current = next;
			for (const watcher of watchers) {
				watcher();
			}
		},
	};
}
