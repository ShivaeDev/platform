import { Effect } from "effect";
import { indexedStore } from "@shivaedev/contract/adapters/indexedStore.ts";
import type { DraftFiles } from "@shivaedev/form/persistence.ts";

const files = indexedStore({ database: "@shivaedev/form/files", store: "files" }, () => globalThis.indexedDB);

export const browserDraftFiles: DraftFiles = {
	getItem: (key) => Effect.tryPromise(() => files("readonly", (rows) => rows.get(key))),
	keys: (start) =>
		Effect.map(
			Effect.tryPromise(() => files("readonly", (rows) => rows.getAllKeys())),
			(keys = []) => keys.map(String).filter((key) => key.startsWith(start)),
		),
	removeItem: (key) => Effect.tryPromise(() => files("readwrite", (rows) => rows.delete(key))),
	setItem: (key, file) => Effect.asVoid(Effect.tryPromise(() => files("readwrite", (rows) => rows.put(file, key)))),
};
