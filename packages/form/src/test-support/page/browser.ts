import { Effect } from "effect";
import { browserDraftStorage } from "@shivaedev/client/adapters/browserDraftStorage.ts";
import { type DraftFiles, DraftStorageProvider } from "@shivaedev/client/DraftStorage.ts";

// Files wait beside a form that the photos package draws, and its stories tell of them.
export const noFiles: DraftFiles = { getItem: () => undefined, keys: () => [], removeItem: () => undefined, setItem: () => undefined };

export function browser() {
	globalThis.localStorage.clear();
	return {
		storage: Effect.runSync(DraftStorageProvider.pipe(Effect.provide(browserDraftStorage))),
		stored: () => Object.values(globalThis.localStorage).join("\n") || undefined,
	};
}
