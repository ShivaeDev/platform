import { Effect, type Latch, Layer } from "effect";
import { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { type DraftStorage, DraftStorageProvider } from "@shivaedev/form/persistence.ts";
import type { StorageWork } from "#test/notes/storageWork.ts";

// The tabs of a story share one happy-dom window, so what a tab changes is told here to the others, and never to itself, as browsers do.
// A desktop app keeps its drafts behind a slow bridge, so every answer waits until this storage answers.
const noStoredNotes = Layer.succeed(QueryStorageProvider, () => ({
	clear: () => undefined,
	getAll: () => [],
	removeItems: () => undefined,
	setItems: () => undefined,
}));

export function bridgedStorage(answers: Latch.Latch, { during }: Pick<StorageWork, "during">) {
	function answered<A, E>(work: Effect.Effect<A, E>) {
		return answers.whenOpen(during(work));
	}
	let changesHere = false;
	function announced(storage: DraftStorage): DraftStorage {
		const { subscribe } = storage;
		const told = Effect.fnUntraced(function* (key: string, change: () => ReturnType<DraftStorage["setItem"]>) {
			const before = globalThis.localStorage.getItem(key);
			const changing = change();
			if (Effect.isEffect(changing)) {
				yield* changing;
			}
			const newValue = globalThis.localStorage.getItem(key);
			if (newValue !== before) {
				changesHere = true;
				globalThis.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: globalThis.localStorage }));
				changesHere = false;
			}
		});
		return {
			...storage,
			getItem: (key) => answered(Effect.sync(() => globalThis.localStorage.getItem(key))),
			keys: (start) => answered(Effect.sync(() => Object.keys(globalThis.localStorage).filter((key) => key.startsWith(start)))),
			removeItem: (key, expected) => answered(told(key, () => storage.removeItem(key, expected))),
			setItem: (key, value, expected) => answered(told(key, () => storage.setItem(key, value, expected))),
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
	return Layer.merge(noStoredNotes, Layer.provide(announcing, browserDraftStorage));
}
