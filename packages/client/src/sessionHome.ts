import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";

// The registry of the page, for one that belongs to somebody on it: there is one answer to who is signed in, however many registries ask.
export const sessionHome = Atom.keepAlive(Atom.make<AtomRegistry.AtomRegistry | undefined>(undefined));

export const home = Effect.map(AtomRegistry.AtomRegistry, (registry) => registry.get(sessionHome) ?? registry);

export function readAtHome<A>(session: Atom.Atom<A>): Atom.Atom<A> {
	return Atom.readable(
		(get): A => {
			const page = get(sessionHome);
			if (page === undefined) {
				return get(session);
			}
			get.addFinalizer(page.subscribe(session, (answer) => get.setSelf(answer)));
			return page.get(session);
		},
		(refresh) => refresh(session),
	);
}
