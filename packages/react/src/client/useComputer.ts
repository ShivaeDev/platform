import { useSyncExternalStore } from "react";
import { COMPUTER } from "@shivaedev/client/computer.ts";

function subscribe(changed: () => void) {
	const computer = matchMedia(COMPUTER);
	computer.addEventListener("change", changed);
	return () => computer.removeEventListener("change", changed);
}

function sitsAtOne() {
	return matchMedia(COMPUTER).matches;
}

// A prerendered page was rendered for no window, so it hydrates as on a phone and takes the computer's shape after.
function beforeHydration() {
	return false;
}

export function useComputer(): boolean {
	return useSyncExternalStore(subscribe, sitsAtOne, beforeHydration);
}
