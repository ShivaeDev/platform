import { Effect, Layer } from "effect";
import { DraftStorageProvider } from "#DraftStorage.ts";

interface Listening {
	readonly form: object;
	readonly key: string;
	readonly listener: (value: string | null) => void;
}

function mutate(key: string, run: () => void) {
	const locks = globalThis.navigator?.locks;
	return locks ? Effect.promise(() => locks.request(`@shivaedev/form/${key}`, run)) : run();
}

export const browserDraftStorage = Layer.sync(DraftStorageProvider, () => {
	const open = new Set<Listening>();
	return () => {
		const form = {};
		// The browser reports a change only to its other windows, so the other forms of this one hear it from here.
		function tellThisWindow(changed: string, value: string | null) {
			for (const listening of open) {
				if (listening.form !== form && listening.key === changed) {
					listening.listener(value);
				}
			}
		}
		return {
			getItem: (key) => globalThis.localStorage.getItem(key),
			keys: (start) => Object.keys(globalThis.localStorage).filter((key) => key.startsWith(start)),
			removeItem: (key, expected) =>
				mutate(key, () => {
					if (expected === undefined || globalThis.localStorage.getItem(key) === expected) {
						globalThis.localStorage.removeItem(key);
						tellThisWindow(key, null);
					}
				}),
			setItem: (key, value, expected) =>
				mutate(key, () => {
					if (expected === undefined || globalThis.localStorage.getItem(key) === expected) {
						globalThis.localStorage.setItem(key, value);
						tellThisWindow(key, value);
					}
				}),
			subscribe: (key, listener) => {
				function changed(event: StorageEvent) {
					if (event.storageArea === globalThis.localStorage && (event.key === key || event.key === null)) {
						listener(event.newValue);
					}
				}
				const listening = { form, key, listener };
				open.add(listening);
				globalThis.addEventListener("storage", changed);
				return () => {
					open.delete(listening);
					globalThis.removeEventListener("storage", changed);
				};
			},
		};
	};
});
