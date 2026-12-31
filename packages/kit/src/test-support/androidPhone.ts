import { Effect } from "effect";

const AGENT = "Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/150.0.0.0 Mobile";

function replace(target: object, name: string, value: unknown) {
	const own = Object.getOwnPropertyDescriptor(target, name);
	Object.defineProperty(target, name, { configurable: true, value });
	return () => {
		Reflect.deleteProperty(target, name);
		if (own !== undefined) {
			Object.defineProperty(target, name, own);
		}
	};
}

// A phone's browser gives the back gesture to the newest watcher that is still there, and to the page's history when there is none.
export const androidPhone = Effect.gen(function* () {
	const watchers: EventTarget[] = [];
	const held = { finger: false };
	class PhoneCloseWatcher extends EventTarget {
		constructor() {
			super();
			watchers.push(this);
		}
		destroy() {
			watchers.splice(watchers.indexOf(this), 1);
		}
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => [
			replace(navigator, "userAgent", AGENT),
			replace(window, "CloseWatcher", PhoneCloseWatcher),
			replace(globalThis, "matchMedia", (query: string) => ({ matches: held.finger && query === "(pointer: coarse)" })),
		]),
		(restores) => Effect.forEach(restores, Effect.sync),
	);
	return {
		back: () => {
			const watcher = watchers.at(-1);
			if (watcher?.dispatchEvent(new Event("cancel", { cancelable: true })) === true) {
				watcher.dispatchEvent(new Event("close"));
			}
			return watcher !== undefined;
		},
		useFinger: () => {
			held.finger = true;
		},
	};
});
