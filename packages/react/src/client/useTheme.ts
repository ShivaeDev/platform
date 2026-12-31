import { useSyncExternalStore } from "react";
import { chooseTheme, chosenTheme, type Theme } from "@shivaedev/client/adapters/themeStorage.ts";

function subscribe(changed: () => void) {
	window.addEventListener("storage", changed);
	return () => window.removeEventListener("storage", changed);
}

// A prerendered page was rendered without the visitor's storage, so it hydrates as the phone's theme and turns to the chosen one after.
function beforeHydration(): Theme {
	return "system";
}

export function useTheme() {
	return { choose: chooseTheme, theme: useSyncExternalStore(subscribe, chosenTheme, beforeHydration) };
}
