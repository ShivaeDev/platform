import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";

// It belongs to the page and not to one client, because whatever ends the page ends the commands of every client with it.
const running = AtomRef.make(0);

export const runningCommands: Atom.Atom<boolean> = Atom.readable((get) => {
	get.addFinalizer(running.subscribe((count) => get.setSelf(count > 0)));
	return running.value > 0;
});

// A client's own counts wake their readers at once, so end this one before them.
export function commandRuns(): () => void {
	running.update((count) => count + 1);
	return () => {
		running.update((count) => count - 1);
	};
}
