import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { type Theme as Choice, chooseTheme, chosenTheme } from "#adapters/themeStorage.ts";

const theme = Atom.writable<Choice, Choice>(
	(get) => {
		// The build writes a page for everybody, and nobody has chosen anything there.
		if (typeof window === "undefined") {
			return "system";
		}
		function changed() {
			get.setSelf(chosenTheme());
		}
		window.addEventListener("storage", changed);
		get.addFinalizer(() => window.removeEventListener("storage", changed));
		return chosenTheme();
	},
	(_, choice) => chooseTheme(choice),
);

// Light, dark or what the phone says. `Theme.set("dark")` turns every open page of the browser and stays for the next visit.
export const Theme = UiAtom.share(theme, { name: "Theme" });
