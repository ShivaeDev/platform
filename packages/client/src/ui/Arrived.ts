import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";

interface Arrival {
	readonly href: string;
	readonly path: string;
	readonly route: unknown;
}

// The page that stands on the screen. It differs from the address while the next page is on its way.
export const Arrived = UiAtom.share(Atom.make<Arrival | undefined>(undefined), { name: "Arrived" });
