import { Effect, Layer } from "effect";
import { DraftStorageProvider } from "@shivaedev/client/DraftStorage.ts";

// A browser stops a closed page where it stands, while a story takes its screen down piece by piece, so a closed tab no longer reaches the drafts.
export function tabStorage(drafts: Layer.Layer<DraftStorageProvider>) {
	let closed = false;
	const layer = Layer.effect(
		DraftStorageProvider,
		Effect.map(DraftStorageProvider, (open) => () => {
			const storage = open();
			return {
				...storage,
				removeItem: (key: string, expected?: string) => (closed ? undefined : storage.removeItem(key, expected)),
				setItem: (key: string, value: string, expected?: string) => (closed ? undefined : storage.setItem(key, value, expected)),
			};
		}),
	);
	return {
		closes: Effect.sync(() => {
			closed = true;
		}),
		layer: Layer.provide(layer, drafts),
	};
}
