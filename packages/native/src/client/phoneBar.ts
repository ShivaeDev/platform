import { Effect } from "effect";
import type { PhoneTab } from "#client/phoneTab.ts";

export interface PhoneBar {
	readonly onSelect: (id: string) => void;
	readonly selected: string;
	readonly tabs: () => readonly PhoneTab[];
}

// In the order the screens came. A change keeps the place, so a screen that is still moving out cannot take the bar back.
const bars = new Map<object, PhoneBar>();
const watchers = new Set<() => void>();
let onChange: (() => void) | undefined;

function drawnBy(change: typeof onChange) {
	onChange = change;
	for (const watcher of watchers) {
		watcher();
	}
}

export function showBar(screen: object, bar: PhoneBar): void {
	bars.set(screen, bar);
	onChange?.();
}

export function removeBar(screen: object): void {
	bars.delete(screen);
	onChange?.();
}

export function openBar(): PhoneBar | undefined {
	return [...bars.values()].at(-1);
}

// False on the web, in an app without the tabBar part, and while the phone's bar does not answer.
export function phoneDrawsBar(): boolean {
	return onChange !== undefined;
}

export function watchPhoneBar(watcher: () => void) {
	watchers.add(watcher);
	return () => {
		watchers.delete(watcher);
	};
}

export function drawBars(changed: () => void) {
	return Effect.acquireRelease(
		Effect.sync(() => drawnBy(changed)),
		() => Effect.sync(() => drawnBy(undefined)),
	);
}
