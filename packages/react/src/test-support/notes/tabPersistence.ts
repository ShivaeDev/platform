import { Effect, type Latch, Layer } from "effect";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";
import { type DraftStorage, DraftStorageProvider } from "@shivaedev/form/persistence.ts";

// happy-dom keeps one local storage for the window but does not tell other tabs of a change, as browsers do.
// A desktop app keeps its drafts behind a slow bridge, so every answer waits until this storage answers.
function announced(storage: DraftStorage, answers: Latch.Latch): DraftStorage {
	function told(key: string, change: () => ReturnType<DraftStorage["setItem"]>) {
		const before = globalThis.localStorage.getItem(key);
		change();
		const newValue = globalThis.localStorage.getItem(key);
		if (newValue !== before) {
			globalThis.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: globalThis.localStorage }));
		}
	}
	return {
		...storage,
		getItem: (key) => answers.whenOpen(Effect.sync(() => globalThis.localStorage.getItem(key))),
		removeItem: (key, expected) => answers.whenOpen(Effect.sync(() => told(key, () => storage.removeItem(key, expected)))),
		setItem: (key, value, expected) => answers.whenOpen(Effect.sync(() => told(key, () => storage.setItem(key, value, expected)))),
	};
}

export function tabPersistence(answers: Latch.Latch) {
	const storage = Layer.effect(
		DraftStorageProvider,
		Effect.map(DraftStorageProvider, (open) => () => announced(open(), answers)),
	);
	return Effect.provide(draftPersistence, Layer.provide(storage, browserDraftStorage));
}
