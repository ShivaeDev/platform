import { Effect, Layer } from "effect";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";
import { type DraftStorage, DraftStorageProvider } from "@shivaedev/form/persistence.ts";

// happy-dom keeps one local storage for the window but does not tell other tabs of a change, as browsers do.
function announced(storage: DraftStorage): DraftStorage {
	function told(key: string, change: () => ReturnType<DraftStorage["setItem"]>) {
		const before = globalThis.localStorage.getItem(key);
		const result = change();
		const newValue = globalThis.localStorage.getItem(key);
		if (newValue !== before) {
			globalThis.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: globalThis.localStorage }));
		}
		return result;
	}
	return {
		...storage,
		removeItem: (key, expected) => told(key, () => storage.removeItem(key, expected)),
		setItem: (key, value, expected) => told(key, () => storage.setItem(key, value, expected)),
	};
}

const announcedStorage = Layer.effect(
	DraftStorageProvider,
	Effect.map(DraftStorageProvider, (open) => () => announced(open())),
).pipe(Layer.provide(browserDraftStorage));

export const tabPersistence = Effect.provide(draftPersistence, announcedStorage);
