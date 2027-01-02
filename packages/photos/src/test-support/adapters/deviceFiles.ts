import { Effect } from "effect";
import { indexedDB } from "fake-indexeddb";

// The browser's storage for files, which the window of a story does not have.
export const deviceFiles = Effect.acquireRelease(
	Effect.sync(() => {
		Object.assign(globalThis, { indexedDB });
	}),
	() => Effect.sync(() => Reflect.deleteProperty(globalThis, "indexedDB")),
);
