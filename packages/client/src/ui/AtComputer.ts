import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { COMPUTER } from "#computer.ts";

const wideWindow = Atom.make((get) => {
	// The build knows no window and draws for a phone.
	if (typeof window === "undefined") {
		return false;
	}
	const wide = window.matchMedia(COMPUTER);
	function changed() {
		get.setSelf(wide.matches);
	}
	wide.addEventListener("change", changed);
	get.addFinalizer(() => wide.removeEventListener("change", changed));
	return wide.matches;
});

// Whether somebody sits at a computer: a wide window with a mouse, as the `computer:` classes say it.
export const AtComputer = UiAtom.share(wideWindow, { name: "AtComputer" });
