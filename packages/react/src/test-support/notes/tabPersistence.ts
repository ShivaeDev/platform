import { Effect, type Latch, Layer } from "effect";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";
import { type DraftStorage, DraftStorageProvider } from "@shivaedev/form/persistence.ts";

// The tabs of a story share one happy-dom window, so what a tab changes is told here to the others, and never to itself, as browsers do.
// A desktop app keeps its drafts behind a slow bridge, so every answer waits until this storage answers.
export function tabPersistence(answers: Latch.Latch) {
	let changesHere = false;
	function announced(storage: DraftStorage): DraftStorage {
		const { subscribe } = storage;
		function told(key: string, change: () => ReturnType<DraftStorage["setItem"]>) {
			const before = globalThis.localStorage.getItem(key);
			change();
			const newValue = globalThis.localStorage.getItem(key);
			if (newValue !== before) {
				changesHere = true;
				globalThis.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: globalThis.localStorage }));
				changesHere = false;
			}
		}
		return {
			...storage,
			getItem: (key) => answers.whenOpen(Effect.sync(() => globalThis.localStorage.getItem(key))),
			removeItem: (key, expected) => answers.whenOpen(Effect.sync(() => told(key, () => storage.removeItem(key, expected)))),
			setItem: (key, value, expected) => answers.whenOpen(Effect.sync(() => told(key, () => storage.setItem(key, value, expected)))),
			...(subscribe && {
				subscribe: (key, listener) =>
					subscribe(key, (value) => {
						if (!changesHere) {
							listener(value);
						}
					}),
			}),
		};
	}
	const announcing = Layer.effect(
		DraftStorageProvider,
		Effect.map(DraftStorageProvider, (open) => () => announced(open())),
	);
	return Effect.provide(draftPersistence, Layer.provide(announcing, browserDraftStorage));
}
